import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { domain, labels, legacy, pageTitle, path, routes, type Id } from '../src/app/routes.ts'
import {
  about,
  awards,
  education,
  featuredProjects,
  jobs,
  profile,
  projects,
  skills,
} from '../src/content/portfolio.ts'
// Ship the notices with the site, including the licenses for the local fonts.
const lock: { packages: Record<string, { dev?: boolean; optional?: boolean; version: string }> } =
  JSON.parse(await readFile('package-lock.json', 'utf8'))
const notices = await Promise.all(
  Object.entries(lock.packages)
    .filter(([key, pkg]) => key && !pkg.dev && !pkg.optional)
    .map(async ([key, pkg]) => {
      const name = key.split('node_modules/').at(-1)!
      const license = (await readdir(key)).find((file) =>
        /^(license|copying)(\.md|\.txt)?$/i.test(file),
      )
      if (!license) throw Error('Missing license for ' + name)
      return (
        name +
        ' ' +
        pkg.version +
        '\n\n' +
        (name === 'stockfish'
          ? 'Stockfish.js 19 Lite, unmodified single-threaded browser build. Corresponding source and build scripts: https://github.com/nmrugg/stockfish.js/tree/v19.0.2\n\n'
          : '') +
        (await readFile(key + '/' + license, 'utf8')).trim()
      )
    }),
)
await writeFile(
  'dist/third-party-notices.txt',
  notices.join('\n\n' + '-'.repeat(60) + '\n\n') + '\n',
)

const template = await readFile('dist/index.html', 'utf8')
const origin = 'https://' + domain
if ((await readFile('dist/CNAME', 'utf8')).trim() !== domain) throw Error('Domain mismatch')
await readFile('dist' + profile.pdf)
const html = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const links = routes
  .map(({ id }) => '<a href="' + path(id) + '">' + labels[id] + '</a>')
  .join(' · ')
const paragraphs = (lines: string[]) => lines.map((line) => '<p>' + html(line) + '</p>').join('')
const section = (heading: string, lines: string[]) =>
  '<h2>' + html(heading) + '</h2>' + paragraphs(lines)
const schools = section('Education', education)
const work = jobs
  .map((job) => section(job.company + ' — ' + job.role, [job.dates, ...job.details]))
  .join('')
const selectedProjects = section(
  'Selected projects',
  featuredProjects.map((p) => p.name + ' — ' + p.detail),
)
const content: Partial<Record<Id, string>> = {
  about: paragraphs(about) + schools + section('Honors', awards),
  experience: work + schools,
  resume: work + selectedProjects + schools,
  skills: Object.entries(skills)
    .map(([name, items]) => section(name, [items.join(', ')]))
    .join(''),
  projects: projects
    .map(
      ({ name, detail, highlights, stack }) =>
        section(name, [detail, stack]) +
        '<details><summary>What I built</summary>' +
        highlights
          .map(({ title, text }) => '<h3>' + html(title) + '</h3>' + paragraphs([text]))
          .join('') +
        '</details>',
    )
    .join(''),
}
for (const { id, path: url } of routes) {
  const title = pageTitle(id)
  const folder = 'dist' + url
  await mkdir(folder, { recursive: true })
  const fallback =
    '<main class="static-copy"><h1>' +
    title +
    '</h1><p>' +
    html(profile.location) +
    '</p><p>' +
    html(profile.intro) +
    '</p><nav>' +
    links +
    '</nav>' +
    (content[id] ?? '') +
    '<p><a href="' +
    profile.pdf +
    '">Download résumé</a> · <a href="mailto:' +
    profile.email +
    '">Email Moshe</a></p></main>'
  const head =
    '<link rel="canonical" href="' +
    origin +
    url +
    '"><meta property="og:title" content="' +
    title +
    '"><meta property="og:url" content="' +
    origin +
    url +
    '">'
  await writeFile(
    folder + 'index.html',
    template
      .replace(/<title>.*?<\/title>/, '<title>' + title + '</title>')
      .replace('<!--metadata-->', head)
      .replace('<!--portfolio-->', fallback),
  )
}
for (const [name, id] of Object.entries(legacy)) {
  if (name === 'index.html') continue
  const dest = path(id)
  await writeFile(
    'dist/' + name,
    '<!doctype html><html lang="en"><meta charset="utf-8"><title>' +
      pageTitle(id) +
      '</title><link rel="canonical" href="' +
      origin +
      dest +
      '"><script>location.replace("' +
      dest +
      '"+location.search+location.hash)</script><a href="' +
      dest +
      '">Continue to ' +
      labels[id] +
      '</a></html>',
  )
}
await writeFile(
  'dist/404.html',
  template
    .replace('<!--metadata-->', '<meta name="robots" content="noindex">')
    .replace('<!--portfolio-->', '<a href="/">Return home</a>'),
)
await writeFile(
  'dist/sitemap.xml',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    routes.map((r) => '<url><loc>' + origin + r.path + '</loc></url>').join('') +
    '</urlset>',
)
