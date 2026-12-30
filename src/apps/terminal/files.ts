import {
  about,
  awards,
  education,
  featuredProjects,
  jobs,
  profile,
  projects,
  skills,
  type Project,
} from '../../content/portfolio'
import { games, labels, path } from '../../app/routes'

export const home = '/Users/visitor'
const work = jobs
  .map((job) =>
    [
      job.company + '  /  ' + job.role,
      '  ' + job.dates,
      ...job.details.map((d) => '  • ' + d),
    ].join('\n'),
  )
  .join('\n\n')
export const sections = {
  about: [profile.name + '  ·  ' + profile.role + '  ·  ' + profile.location, ...about].join(
    '\n\n',
  ),
  skills: Object.entries(skills)
    .map(([name, items]) => name + '\n  ' + items.join(', '))
    .join('\n\n'),
  projects: projects.map((p) => p.name + '  [' + p.slug + ']\n' + p.detail).join('\n\n'),
  education: education.join('\n') + '\n\n' + awards.join('\n'),
  experience: work,
  contact: [profile.location, profile.email, profile.linkedin, profile.github].join('\n'),
  games: games.map((game) => labels[game] + '   →   play ' + game).join('\n'),
}
export function describe(p: Project) {
  const highlights = p.highlights.map(({ title, text }) => title + '\n' + text)
  return [p.name + '  /  ' + p.tag, p.stack, p.detail, ...highlights, p.demo, p.source, p.access]
    .filter(Boolean)
    .join('\n\n')
}
export const resume = [
  profile.name + '  ·  ' + profile.role,
  sections.contact,
  'EXPERIENCE',
  work,
  'SELECTED PROJECTS',
  ...featuredProjects.map((p) => p.name + '\n' + p.detail),
  'EDUCATION',
  sections.education,
  'SKILLS',
  sections.skills,
].join('\n\n')
export const files = new Map<string, string>([
  ...Object.entries(sections).map(([name, value]): [string, string] => [
    '/' + name + '.txt',
    value,
  ]),
  ...projects.map((p): [string, string] => ['/projects/' + p.slug + '.md', describe(p)]),
  ...games.map((g): [string, string] => [
    '/games/' + g + '.app',
    labels[g] + '  ' + path(g) + '\nType play ' + g + ' to launch.',
  ]),
  ['/resume.txt', resume],
  ['/resume.pdf', 'Résumé PDF · Use open resume.pdf to preview.'],
  [
    '/README.md',
    'Welcome to Portfolio OS. Type help to explore. This is a virtual home directory. Files in ~/notes last until you close Terminal.',
  ],
])
export const directories = ['/', '/projects', '/games', '/notes']
export function resolvePath(cwd: string, input: string) {
  const value = input.replace(/^~(?=\/|$)/, '').replace(/^\/Users\/visitor(?=\/|$)/, '')
  const parts: string[] = []
  for (const part of ((value.startsWith('/') || !value ? '' : cwd + '/') + value).split('/')) {
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  }
  return '/' + parts.join('/')
}
export function children(folder: string, notes: Map<string, string>) {
  const prefix = folder === '/' ? '/' : folder + '/'
  const atLevel = (file: string) =>
    file.startsWith(prefix) &&
    file.length > prefix.length &&
    !file.slice(prefix.length).includes('/')
  return [
    ...directories.filter(atLevel).map((dir) => dir + '/'),
    ...[...files.keys(), ...notes.keys()].filter(atLevel),
  ].map((key) => key.slice(prefix.length))
}
export const prettyPath = (cwd: string) => '~' + (cwd === '/' ? '' : cwd)
