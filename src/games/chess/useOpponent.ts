import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Chess } from 'chess.js'
import { enginePosition, stockfishURL, strength, type Level } from './engine'

// A worker belongs to one active match. Keep its network and transposition
// table between moves. Discard an interrupted search along with its messages.
export function useOpponent(
  board: Chess,
  level: Level,
  elo: number,
  active: boolean,
  thinking: boolean,
  reply: (san: string) => void,
) {
  const [error, fail] = useState(false)
  const [retry, again] = useState(0)
  const [ready, setReady] = useState(false)
  const engine = useRef<Worker | null>(null)
  const receive = useEffectEvent(reply)
  useEffect(() => {
    fail(false)
    setReady(false)
    if (!active || level === 'Local') return
    let worker: Worker
    try {
      worker = new Worker(stockfishURL)
    } catch {
      fail(true)
      return
    }
    engine.current = worker
    let waiting = true
    const timeout = setTimeout(() => {
      if (waiting) fail(true)
    }, 30000)
    worker.onerror = () => fail(true)
    worker.onmessage = ({ data }) => {
      if (data === 'uciok') {
        for (const command of strength(elo)) worker.postMessage(command)
        worker.postMessage('ucinewgame')
        worker.postMessage('isready')
      } else if (data === 'readyok') {
        waiting = false
        clearTimeout(timeout)
        setReady(true)
      }
    }
    worker.postMessage('uci')
    return () => {
      clearTimeout(timeout)
      engine.current = null
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
    }
  }, [level, elo, active, retry])
  useEffect(() => {
    const worker = engine.current
    if (!worker || !thinking || !ready || error || !active) return
    const timeout = setTimeout(() => fail(true), 12000)
    function handle({ data }: MessageEvent<string>) {
      const best = /^bestmove ([a-h][1-8][a-h][1-8][qrbn]?)/.exec(data)?.[1]
      if (!best) return
      const move = board.moves({ verbose: true }).find((m) => m.lan === best)
      clearTimeout(timeout)
      if (move) receive(move.san)
      else fail(true)
    }
    worker.addEventListener('message', handle)
    worker.postMessage(enginePosition(board))
    worker.postMessage('go movetime ' + (elo === 0 ? 1900 : elo >= 2400 ? 1100 : 550))
    return () => {
      clearTimeout(timeout)
      worker.removeEventListener('message', handle)
    }
  }, [board, thinking, ready, active, error, level, elo])
  return { error, ready: level === 'Local' || ready, retry: () => again((n) => n + 1) }
}
