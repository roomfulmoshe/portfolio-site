import { useEffect, useRef, useState } from 'react'
import type { Chess } from 'chess.js'
import { enginePosition, readEvaluation, stockfishURL, type Evaluation } from './engine'

// Keep analysis separate from the opponent's Elo, clock and bestmove handler.
function useEvaluation(board: Chess, active: boolean) {
  const engine = useRef<Worker | null>(null)
  const [result, setResult] = useState<{ board: Chess; score?: Evaluation }>()

  useEffect(() => {
    return () => {
      engine.current?.terminate()
      engine.current = null
    }
  }, [active])

  useEffect(() => {
    if (!active) return
    let worker: Worker
    try {
      worker = engine.current ?? new Worker(stockfishURL)
      engine.current = worker
    } catch {
      setResult({ board })
      return
    }
    let finished = false
    let score: Evaluation | undefined
    const fail = () => {
      clearTimeout(timeout)
      worker.terminate()
      engine.current = null
      setResult({ board })
    }
    const timeout = setTimeout(fail, 10000)
    worker.onerror = fail
    worker.onmessage = ({ data }: MessageEvent<string>) => {
      if (data === 'readyok') {
        worker.postMessage(enginePosition(board))
        worker.postMessage('go movetime 250')
      } else if (data.startsWith('bestmove')) {
        clearTimeout(timeout)
        finished = true
        setResult({ board, score })
      } else {
        score = readEvaluation(data, board.turn()) ?? score
      }
    }
    worker.postMessage('isready')
    return () => {
      clearTimeout(timeout)
      worker.onmessage = null
      worker.onerror = null
      // An interrupted search could otherwise post its score for a different position.
      if (!finished) {
        worker.terminate()
        engine.current = null
      }
    }
  }, [board, active])

  return result
}

type Props = { board: Chess; flip: boolean; active: boolean; over: string }

export default function EvaluationBar({ board, flip, active, over }: Props) {
  const result = useEvaluation(board, active && !over)
  const pending = !over && result?.board !== board
  let score = result?.score
  if (over) {
    score = board.isDraw()
      ? { white: 50, label: '½', description: over }
      : {
          white: board.turn() === 'w' ? 0 : 100,
          label: board.isCheckmate() ? '#' : '⚑',
          description: over,
        }
  }
  // Hold the last fill while thinking so the bar moves straight to the next score.
  const white = score?.white ?? 50
  const description = pending
    ? 'Evaluating position'
    : (score?.description ?? 'Evaluation unavailable')
  return (
    <div
      className={'eval-bar' + (flip ? ' flipped' : '')}
      role="meter"
      aria-label="Position evaluation"
      aria-busy={pending}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(white)}
      aria-valuetext={description}
      title={description}
    >
      <div className="eval-white" style={{ height: white + '%' }} />
      <span className={white >= 50 ? 'w' : 'b'}>{pending ? '…' : (score?.label ?? '–')}</span>
    </div>
  )
}
