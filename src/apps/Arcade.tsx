import { lazy, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { labels, path } from '../app/routes'
import { Icon } from '../components/Icon'
import { PuffinIcon, puffinPath } from '../games/puffin-post/Puffin'
const PuffinPost = lazy(() => import('../games/puffin-post/PuffinPost'))
// Keep this order local to Arcade. The Dock and Home Screen use their own list.
const entries = [
  ['chess', 'Play a friend or choose Stockfish’s strength.'],
  ['2048', 'Slide and merge. Try today’s board.'],
  ['blackjack', 'Practice a hand with play chips.'],
  ['puffin-post', 'Tap to fly and collect the mail.'],
  ['vector-storm', 'Steer, fire and survive the next wave.'],
  ['neon-cycles', 'Race a rival and cut off their trail.'],
] as const

export default function Arcade({ active }: { active: boolean }) {
  const location = useLocation()
  const playing = new URLSearchParams(location.search).get('play') === 'puffin-post'
  // Remember which screen to paint when the Arcade window loses focus.
  const [screen, setScreen] = useState<'new' | 'menu' | 'flight'>(playing ? 'flight' : 'new')
  useEffect(() => {
    if (location.pathname !== path('games')) return
    setScreen((old) => (playing ? 'flight' : old === 'flight' ? 'menu' : old))
  }, [playing, location.pathname])
  const flying = location.pathname === path('games') ? playing : screen === 'flight'
  return (
    <>
      {(flying || screen !== 'new') && (
        <div hidden={!flying} className="arcade-flight">
          <PuffinPost active={active && flying} />
        </div>
      )}
      {!flying && (
        <div className="portfolio page-games">
          <h1>Arcade</h1>
          <div className="arcade">
            {entries.map(([game, pitch]) => {
              const puffin = game === 'puffin-post'
              return (
                <Link
                  key={game}
                  to={puffin ? puffinPath : path(game)}
                  state={puffin ? { fromArcade: true } : undefined}
                >
                  {puffin ? <PuffinIcon /> : <Icon id={game} />}
                  <div>
                    <h2>{puffin ? 'Puffin Post' : labels[game]}</h2>
                    <p>{pitch}</p>
                  </div>
                  <ChevronRight />
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}
