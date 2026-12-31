import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BatteryFull, Signal, Wifi, Search, ArrowUpRight, CodeXml } from 'lucide-react'
import { labels, games, path, type Id, type AppId } from '../app/routes'
import { profile } from '../content/portfolio'
import { Icon } from '../components/Icon'
import { PuffinIcon, puffinPath } from '../games/puffin-post/Puffin'
export function Clock({ mobile = false }: { mobile?: boolean }) {
  const [time, set] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 5000)
    return () => clearInterval(t)
  }, [])
  return (
    <time>
      {!mobile &&
        time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
          '　'}
      {time
        .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
        .replace(mobile ? / [AP]M/ : '', '')}
    </time>
  )
}
function Launcher({ id, running = false }: { id: Id; running?: boolean }) {
  return (
    <Link to={path(id)} aria-label={labels[id]} data-running={running}>
      <Icon id={id} />
      <span className="caption">{labels[id]}</span>
    </Link>
  )
}
const shortcuts: Id[] = [
  'terminal',
  'about',
  'projects',
  'experience',
  'resume',
  'contact',
  'games',
  ...games,
]
export function Dock({ running }: { running: AppId[] }) {
  const list: Id[] = [...shortcuts, ...running.filter((id) => !shortcuts.includes(id))]
  return (
    <nav aria-label="Dock" className="dock">
      {list.map((id) => (
        <Launcher key={id} id={id} running={running.some((a) => a === id)} />
      ))}
    </nav>
  )
}
export function Phone({
  covered,
  search,
  flip,
}: {
  covered: boolean
  search: () => void
  flip?: () => void
}) {
  return (
    <div className="phone-home" inert={covered}>
      <div className="statusbar">
        <Clock mobile />
        {flip ? <button onClick={flip}>Desktop</button> : <div className="island" />}
        <div>
          <Signal />
          <Wifi />
          <BatteryFull />
        </div>
      </div>
      <div className="phone-scroll">
        <Link to="/about/" className="widget">
          <ArrowUpRight />
          <h1>{profile.name}</h1>
          <b>
            {profile.role} · {profile.location}
          </b>
          <p>{profile.intro}</p>
        </Link>
        <nav aria-label="Phone apps" className="grid">
          {(['projects', 'experience', 'skills', 'about', ...games] as Id[]).map((id) =>
            id === 'vector-storm' ? (
              <Link key="puffin-post" to={puffinPath}>
                <PuffinIcon />
                <span className="caption">Puffin Post</span>
              </Link>
            ) : (
              <Launcher key={id} id={id} />
            ),
          )}
          <a href={profile.github} target="_blank" rel="noopener noreferrer">
            <span className="app-icon">
              <CodeXml />
            </span>
            GitHub
          </a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
            <span className="app-icon icon-in" aria-hidden="true">
              in
            </span>
            LinkedIn
          </a>
        </nav>
        <button className="phone-search" onClick={search}>
          <Search size={14} /> Search
        </button>
      </div>
      <nav aria-label="Phone dock" className="phone-dock">
        {(['resume', 'contact', 'games', 'email'] as Id[]).map((id) => (
          <Launcher id={id} key={id} />
        ))}
      </nav>
    </div>
  )
}
