import { lazy, Suspense, useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ArrowUpRight, Download, ChevronRight, MapPin, FileText, Mail } from 'lucide-react'
import {
  profile,
  about,
  jobs,
  education,
  skills,
  awards,
  featuredProjects,
} from '../content/portfolio'
import { games, labels, path, type AppId } from '../app/routes'
import { Icon } from '../components/Icon'
import Projects from './Projects'
import Email, { CopyAddress } from './Email'
const Preview = lazy(() => import('./Preview'))
const pitches = [
  'Play a friend or choose Stockfish’s strength.',
  'Steer, fire and survive the next wave.',
  'Practice a hand with play chips.',
  'Race a rival and cut off their trail.',
  'Slide and merge. Try today’s board.',
]
const external = { target: '_blank', rel: 'noopener noreferrer' }
function Contact() {
  return (
    <>
      <div className="identity">
        <strong>MS</strong>
        <h2>{profile.name}</h2>
        <p>
          {profile.role} · {profile.location}
        </p>
      </div>
      <div className="directory">
        <CopyAddress />
        <Link to="/email/">
          Write an email <Mail />
        </Link>
        <a href={profile.github} {...external}>
          GitHub <ArrowUpRight />
        </a>
        <a href={profile.linkedin} {...external}>
          LinkedIn <ArrowUpRight />
        </a>
        <Link to="/resume/">
          Résumé <ChevronRight />
        </Link>
      </div>
    </>
  )
}
export default function Portfolio({ id }: { id: AppId }) {
  const current = useLocation()
  const navigate = useNavigate()
  const pdf =
    id === 'resume' &&
    current.pathname === path('resume') &&
    new URLSearchParams(current.search).get('view') === 'pdf'
  const [preview, setPreview] = useState(pdf)
  useEffect(() => {
    if (pdf) setPreview(true)
  }, [pdf])
  if (id === 'resume' && preview)
    return (
      <Suspense fallback={<div className="loading">Opening PDF…</div>}>
        <Preview
          back={() => {
            setPreview(false)
            if (pdf) navigate(path('resume'), { replace: true })
          }}
        />
      </Suspense>
    )
  return (
    <div className={'portfolio page-' + id}>
      {id === 'email' && <Email />}
      {id === 'projects' && <Projects />}
      {id === 'about' && (
        <>
          <small>About me</small>
          <h1>Hi, I’m Moshe.</h1>
          <div className="place">
            {profile.role}
            <MapPin />
            {profile.location}
          </div>
          {about.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <div className="pills">
            {(['projects', 'experience', 'skills', 'chess', 'contact'] as const).map((s) => (
              <Link key={s} to={path(s)}>
                {labels[s]} ↗
              </Link>
            ))}
          </div>
          <h2>Education</h2>
          {education.map((item) => (
            <p key={item}>{item}</p>
          ))}
          <h2>Honors</h2>
          <ul>
            {awards.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </>
      )}
      {id === 'skills' && (
        <>
          <h1>Skills</h1>
          {Object.entries(skills).map(([title, items]) => (
            <section key={title}>
              <h2>{title}</h2>
              <div className="pills">
                {items.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
      {(id === 'experience' || id === 'resume') && (
        <>
          {id === 'resume' ? (
            <>
              <div className="pdf-actions">
                <button onClick={() => setPreview(true)}>
                  <FileText /> View PDF
                </button>
                <a href={profile.pdf} download>
                  <Download /> Download
                </a>
              </div>
              <h1>{profile.name}</h1>
              <p>
                {profile.role} · {profile.location}
              </p>
            </>
          ) : (
            <h1>Experience</h1>
          )}
          <div className="timeline">
            {jobs.map((job) => (
              <article key={job.company}>
                <small>{job.dates}</small>
                <h2>{job.role}</h2>
                <b>{job.company}</b>
                <p>{job.details[0]}</p>
                {job.details.length > 1 && (
                  <ul>
                    {job.details.slice(1).map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
          {id === 'resume' && (
            <section className="resume-projects">
              <h2>Selected projects</h2>
              {featuredProjects.map((project) => (
                <p key={project.slug}>
                  <strong>{project.name}</strong>
                  {project.detail}
                </p>
              ))}
            </section>
          )}
          <h2>Education</h2>
          {education.map((e) => (
            <p key={e}>{e}</p>
          ))}
          <div className="pills">
            <Link to="/skills/">Skills ↗</Link>
            <Link to="/projects/">Projects ↗</Link>
            <Link to="/contact/">Contact ↗</Link>
          </div>
        </>
      )}
      {id === 'contact' && <Contact />}
      {id === 'games' && (
        <>
          <h1>Arcade</h1>
          <div className="arcade">
            {games.map((game, i) => (
              <Link key={game} to={path(game)}>
                <Icon id={game} />
                <div>
                  <h2>{labels[game]}</h2>
                  <p>{pitches[i]}</p>
                </div>
                <ChevronRight />
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
