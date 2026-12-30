import { ArrowUpRight, ChevronDown, Database, Map, Monitor } from 'lucide-react'
import { featuredProjects, otherProjects, type Project } from '../content/portfolio'
import './projects.css'

const external = { target: '_blank', rel: 'noopener noreferrer' }

// Two small, scalable illustrations of the projects' interactive features.
function Artwork({ slug }: { slug: string }) {
  if (slug === 'commerce')
    return (
      <svg viewBox="0 0 160 108" aria-hidden="true">
        <g transform="rotate(-13 56 54)">
          <rect x="20" y="24" width="70" height="61" rx="9" fill="#97ccc2" stroke="#407a7933" />
          <rect x="25" y="29" width="60" height="51" rx="5" fill="#4d9c95" />
        </g>
        <g transform="rotate(14 108 56)">
          <rect x="69" y="24" width="70" height="61" rx="9" fill="#ffdfb1" stroke="#70634a33" />
          <rect x="74" y="29" width="60" height="51" rx="5" fill="#fbb16e" />
        </g>
        <rect x="42" y="20" width="76" height="70" rx="10" fill="#143e5233" />
        <rect x="42" y="17" width="76" height="70" rx="10" fill="#fff" />
        <rect x="47" y="22" width="66" height="60" rx="6" fill="#173950" />
        <path d="M60 43l20-11 20 11-20 11z" fill="#f8e2bb" />
        <path d="M60 43l20 11v21L60 64z" fill="#edae78" />
        <path d="M100 43L80 54v21l20-11z" fill="#dc825e" />
        <path d="M68 38.5l20 11v9l5-3v-9L73 36z" fill="#fff8e5" />
        <path
          d="M109 4q2 14 15 15-13 2-15 15-2-13-15-15 13-1 15-15M130 21q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9"
          fill="white"
        />
      </svg>
    )
  if (slug === 'inkwell')
    return (
      <svg viewBox="0 0 160 108" aria-hidden="true">
        <g fill="none" stroke="#c0b5ff" strokeWidth=".8" opacity=".66">
          {[16, 31, 46, 62].map((r) => (
            <ellipse
              key={r}
              cx="80"
              cy="54"
              rx={r * 1.18}
              ry={r * 0.61}
              transform="rotate(-20 80 54)"
            />
          ))}
          <path d="M30 40L80 54L107 26L135 69L80 54L56 82L30 40M107 26L65 36L56 82" />
        </g>
        {[
          [80, 54, 8],
          [30, 40, 5],
          [56, 82, 5],
          [107, 26, 6],
          [135, 69, 4],
          [65, 36, 3],
          [119, 90, 2],
          [24, 87, 2],
          [140, 19, 2],
          [57, 13, 2],
        ].map(([cx, cy, r], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            fill={['#fff', '#8ddefb', '#ffbb95', '#d6bcff'][i % 4]}
          />
        ))}
      </svg>
    )
  const Symbol = slug === 'portfolio' ? Monitor : slug === 'vertisite' ? Map : Database
  return <Symbol aria-hidden="true" />
}
function ProjectCard({ project: p }: { project: Project }) {
  return (
    <article className={'project ' + p.slug}>
      <div className="project-art">
        <Artwork slug={p.slug} />
      </div>
      <div className="project-copy">
        <header>
          <h2>{p.name}</h2>
          <small>{p.tag}</small>
        </header>
        <p>{p.detail}</p>
        <details>
          <summary aria-label={'What I built for ' + p.name}>
            What I built <ChevronDown aria-hidden="true" />
          </summary>
          {p.highlights.map(({ title, text }) => (
            <section key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </section>
          ))}
        </details>
        <span className="stack">{p.stack}</span>
        <div className="project-links">
          {p.demo && (
            <a href={p.demo} {...external}>
              Live demo <ArrowUpRight />
            </a>
          )}
          {p.source && (
            <a href={p.source} {...external}>
              Source <ArrowUpRight />
            </a>
          )}
          {p.access && <span>{p.access}</span>}
        </div>
      </div>
    </article>
  )
}
export default function Projects() {
  return (
    <>
      <h1>Selected projects</h1>
      <div className="project-list">
        <div className="featured-projects">
          {featuredProjects.map((p) => (
            <ProjectCard key={p.slug} project={p} />
          ))}
        </div>
        {otherProjects.map((p) => (
          <ProjectCard key={p.slug} project={p} />
        ))}
      </div>
    </>
  )
}
