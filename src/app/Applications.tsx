import { Component, lazy, Suspense, type ReactNode } from 'react'
import Terminal from '../apps/Terminal'
import Portfolio from '../apps/Portfolio'
import Arcade from '../apps/Arcade'
import type { AppId } from './routes'
const arcade = {
  chess: lazy(() => import('../games/chess/Chess')),
  'neon-cycles': lazy(() => import('../games/neon-cycles/NeonCycles')),
  'vector-storm': lazy(() => import('../games/vector-storm/VectorStorm')),
  blackjack: lazy(() => import('../games/blackjack/Blackjack')),
  '2048': lazy(() => import('../games/2048/Tiles')),
}
class AppError extends Component<{ children: ReactNode }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  render() {
    if (this.state.broken)
      return (
        <div className="loading">
          This app couldn’t start. <button onClick={() => window.location.reload()}>Reload</button>
        </div>
      )
    return this.props.children
  }
}
export default function Application({ id, active }: { id: AppId; active: boolean }) {
  const Game = arcade[id as keyof typeof arcade]
  return (
    <AppError>
      <Suspense
        fallback={
          <div className="loading" role="status">
            Opening…
          </div>
        }
      >
        {Game ? (
          <Game active={active} />
        ) : id === 'games' ? (
          <Arcade active={active} />
        ) : id === 'terminal' ? (
          <Terminal active={active} />
        ) : (
          <Portfolio id={id} />
        )}
      </Suspense>
    </AppError>
  )
}
