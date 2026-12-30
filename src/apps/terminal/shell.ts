import { apps, games, labels, type AppId } from '../../app/routes'
import { projects, profile } from '../../content/portfolio'
import {
  children,
  describe,
  directories,
  files,
  home,
  prettyPath,
  resolvePath,
  resume,
  sections,
} from './files'

const aliases: Record<string, string> = {
  cv: 'resume',
  résumé: 'resume',
  work: 'experience',
  arcade: 'games',
  tron: 'neon-cycles',
  game: 'vector-storm',
  vector: 'vector-storm',
  cycles: 'neon-cycles',
  email: 'contact',
  '?': 'help',
  cls: 'clear',
  man: 'help',
  fetch: 'neofetch',
}
const builtins = [
  'help',
  'home',
  'whoami',
  'resume',
  'ls',
  'cd',
  'pwd',
  'tree',
  'cat',
  'echo',
  'touch',
  'rm',
  'date',
  'uptime',
  'neofetch',
  'open',
  'play',
  'history',
  'clear',
  'grep',
  'head',
  'tail',
  'sort',
  'uniq',
  'wc',
  'theme',
  'matrix',
  'ps',
  'which',
]
export const themes = ['mint', 'amber', 'ocean', 'violet'] as const
export type Theme = (typeof themes)[number]
const commands = [
  ...new Set([...builtins, ...Object.keys(sections), ...apps, ...Object.keys(aliases)]),
].sort()
const usage = [
  'Portfolio',
  '  about   projects   skills   experience   education   resume   contact   games',
  '  projects inkwell               Read one project in detail',
  '  open projects                  Open an app in a window',
  '  open resume.pdf                Preview my résumé',
  '  play chess                     Launch a game',
  '',
  'Shell',
  '  ls  cd  pwd  tree  cat  echo   Browse the virtual filesystem',
  '  grep  head  tail  wc  sort  uniq   Filter output through pipes',
  '  touch  rm  >  >>               Write session files in ~/notes',
  '  date  ps  history  uptime  whoami  which  clear  home',
  '',
  'Try it',
  '  skills | grep -i python',
  '  cat projects/inkwell.md | head -n 5',
  '  echo "play chess" > notes/todo.txt',
  '  neofetch      matrix      theme violet',
  '',
  'Tab completes names. ↑ ↓ recall commands. Ctrl R searches history.',
  'Ctrl C cancels. Ctrl L clears. Type !! to repeat a command.',
].join('\n')

export type Session = {
  cwd: string
  last: string
  notes: Map<string, string>
  history: string[]
  theme: Theme
}
export function initialSession(): Session {
  return { cwd: '/', last: '/', history: [], notes: new Map(), theme: 'mint' }
}
export type Result = {
  output: string
  error?: boolean
  open?: AppId
  preview?: boolean
  links?: AppId[]
  effect?: 'home' | 'clear' | 'matrix'
}
type Runtime = { size: string; uptime: number; running: AppId[] }
const normalize = (cmd: string) => (Object.hasOwn(aliases, cmd) ? aliases[cmd] : cmd)
const out = (output: string): Result => ({ output })
const bad = (output: string): Result => ({ output, error: true })
const isApp = (id: string): id is AppId => apps.some((app) => app === id)
const gameId = (name: string) => games.find((g) => g === normalize(name))

export function complete(session: Session, input: string) {
  const start = input.lastIndexOf(' ') + 1,
    word = input.slice(start),
    command = input.split(' ')[0]
  const offset = word.lastIndexOf('/') + 1,
    prefix = word.slice(0, offset)
  const paths = children(
    prefix ? resolvePath(session.cwd, prefix) : session.cwd,
    session.notes,
  ).map((p) => prefix + p)
  let choices: string[]
  if (!start) choices = commands
  else if (command === 'cd') choices = paths.filter((p) => p.endsWith('/'))
  else if (command === 'theme') choices = [...themes]
  else if (command === 'open') choices = [...apps, 'resume.pdf']
  else if (command === 'play') choices = [...games]
  else if (command === 'projects') choices = projects.map((p) => p.slug)
  else choices = paths
  const matches = choices.filter((s) => s.toLowerCase().startsWith(word.toLowerCase()))
  let common = matches[0] ?? word
  while (!matches.every((m) => m.startsWith(common))) common = common.slice(0, -1)
  return { value: input.slice(0, start) + common, matches }
}

// Quoting and operators are interpreted here. Guest input never reaches a host shell.
export function tokenize(line: string) {
  const tokens: string[][] = [[]]
  let quote = '',
    word = '',
    escape = false,
    started = false
  const flush = () => {
    if (started) tokens.at(-1)!.push(word)
    word = ''
    started = false
  }
  let target: string[] | undefined,
    append = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (escape) {
      word += c
      started = true
      escape = false
      continue
    }
    if (c === '\\' && quote !== "'") {
      escape = true
      continue
    }
    if (quote) {
      if (quote === c) quote = ''
      else word += c
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      started = true
      continue
    }
    if (c === '|' || c === '>') {
      flush()
      if (target || !tokens.at(-1)!.length) throw Error('Unexpected operator ' + c)
      if (c === '>') {
        append = line[i + 1] === '>'
        if (append) i++
        target = []
        tokens.push(target)
      } else tokens.push([])
    } else if (/\s/.test(c)) flush()
    else {
      word += c
      started = true
    }
  }
  if (quote || escape) throw Error('Unfinished quote or escape')
  flush()
  if (target) {
    tokens.pop()
    if (target.length !== 1) throw Error('Expected one output file')
  }
  if (tokens.some((args) => !args.length)) throw Error('Missing command')
  return { tokens, target: target?.[0], append }
}

export function execute(session: Session, raw: string, runtime: Runtime): Result {
  const text = raw === '!!' ? session.history.at(-1) : raw
  if (!text) return bad('No previous command')
  session.history = [...session.history.slice(-99), text]
  const location = (name: string) => resolvePath(session.cwd, name)
  const read = (name: string) => {
    const key = location(name)
    const contents = files.get(key) ?? session.notes.get(key)
    if (contents === undefined)
      throw Error(name + (directories.includes(key) ? ' is a directory' : ' not found'))
    return contents
  }
  function write(name: string, content: string | undefined, append = false) {
    const key = location(name)
    if (!/^\/notes\/[\w.-]{1,60}$/.test(key))
      throw Error('Only ~/notes is writable. Try echo hello > ~/notes/hello.txt')
    const old = session.notes.get(key)
    if (content === undefined) {
      if (!session.notes.delete(key)) throw Error(name + ' not found')
      return
    }
    const value = append && old ? old + '\n' + content : content
    if (value.length > 16000 || (!session.notes.has(key) && session.notes.size >= 40))
      throw Error('Notes limit reached')
    session.notes.set(key, value)
  }
  function run([name, ...args]: string[], input?: string): Result {
    const verb = name.toLowerCase()
    const cmd = normalize(verb)
    const param = args[0] ?? ''
    const joined = args.join(' ').toLowerCase().replaceAll(' ', '-')
    const source = (names: string[]) => (names.length ? names.map(read).join('\n') : (input ?? ''))
    if (cmd === 'help') return out(usage)
    if (cmd === 'home' || cmd === '~' || cmd === '/') {
      session.cwd = '/'
      return { output: '', effect: 'home' }
    }
    if (cmd === 'matrix' || cmd === 'clear') return { output: '', effect: cmd }
    if (cmd === 'whoami')
      return out(
        'visitor@moshe\n' +
          profile.name +
          '  ·  ' +
          profile.role +
          '  ·  ' +
          profile.location +
          '\n' +
          profile.intro,
      )
    if (cmd === 'resume') return { output: resume, links: ['resume'] }
    if (cmd === 'projects' && param) {
      const project = projects.find((p) => p.slug === joined)
      return project
        ? { output: describe(project), links: ['projects'] }
        : bad('Try projects ' + projects.map((p) => p.slug).join(' | '))
    }
    if (Object.hasOwn(sections, cmd)) {
      const output = sections[cmd as keyof typeof sections]
      const links: AppId[] =
        cmd === 'games'
          ? [...games]
          : cmd === 'contact'
            ? ['contact', 'email']
            : isApp(cmd)
              ? [cmd]
              : ['experience']
      return { output, links }
    }
    if (cmd === 'open' || cmd === 'play' || gameId(cmd)) {
      const key = (cmd === 'play' || cmd === 'open' ? joined : cmd)
        .replace(/\/$/, '')
        .split('/')
        .at(-1)!
        .replace(/\.(app|txt|pdf|md)$/, '')
      const id = cmd === 'open' && key === 'email' ? 'email' : normalize(key)
      if (cmd === 'play' && !gameId(id)) return bad('Try play chess or type games')
      if (!isApp(id)) return bad('Unknown app. Try open projects or open chess.')
      return {
        output: 'Opening ' + labels[id] + '…',
        open: id,
        preview: id === 'resume' && joined.endsWith('.pdf'),
      }
    }
    if (cmd === 'pwd') return out(home + (session.cwd === '/' ? '' : session.cwd))
    if (cmd === 'cd' || cmd === '..') {
      const dest =
        cmd === '..' ? location('..') : param === '-' ? session.last : location(param || '~')
      if (!directories.includes(dest)) return bad('cd: no such directory: ' + param)
      session.last = session.cwd
      session.cwd = dest
      return out('')
    }
    if (cmd === 'ls' || cmd === 'tree') {
      const folder = location(args.find((a) => !a.startsWith('-')) ?? '.')
      if (!directories.includes(folder))
        return files.has(folder) || session.notes.has(folder)
          ? out(folder)
          : bad('No such path: ' + folder)
      const list = children(folder, session.notes)
      if (cmd === 'tree')
        return out(
          [
            prettyPath(folder),
            ...list.flatMap((file, i) => {
              const last = i === list.length - 1
              const line = (last ? '└── ' : '├── ') + file
              return file.endsWith('/')
                ? [
                    line,
                    ...children(resolvePath(folder, file), session.notes).map(
                      (item, j, group) =>
                        (last ? '    ' : '│   ') +
                        (j === group.length - 1 ? '└── ' : '├── ') +
                        item,
                    ),
                  ]
                : [line]
            }),
          ].join('\n'),
        )
      if (args.some((a) => /^-[a-z]*l/.test(a)))
        return out(
          list
            .map(
              (n) =>
                (n.endsWith('/')
                  ? 'dr-xr-xr-x'
                  : folder === '/notes'
                    ? '-rw-------'
                    : '-r--r--r--') +
                '  visitor  ' +
                n,
            )
            .join('\n'),
        )
      return out(list.join('   '))
    }
    if (cmd === 'cat') return out(source(args))
    if (cmd === 'touch' || cmd === 'rm') {
      if (!param) return bad('Usage: ' + cmd + ' ~/notes/filename')
      write(param, cmd === 'touch' ? (session.notes.get(location(param)) ?? '') : undefined)
      return out('')
    }
    if (cmd === 'echo')
      return out(
        args
          .join(' ')
          .replace(/\$(USER|HOME|PWD)\b/g, (_, key) =>
            key === 'USER'
              ? 'visitor'
              : key === 'HOME'
                ? home
                : home + (session.cwd === '/' ? '' : session.cwd),
          ),
      )
    if (cmd === 'grep') {
      const insensitive = param === '-i'
      if (insensitive) args.shift()
      const needle = args.shift()
      if (!needle) return bad('Usage: grep [-i] text [file]')
      const normalizeCase = (s: string) => (insensitive ? s.toLowerCase() : s)
      return out(
        source(args)
          .split('\n')
          .filter((line) => normalizeCase(line).includes(normalizeCase(needle)))
          .join('\n'),
      )
    }
    if (cmd === 'head' || cmd === 'tail') {
      let n = 10
      if (param === '-n') {
        args.shift()
        n = Number(args.shift())
      } else if (/^-\d+$/.test(param)) n = Number(args.shift()!.slice(1))
      if (!Number.isInteger(n) || n < 0) return bad('Expected a line count')
      const lines = source(args).split('\n')
      return out(!n ? '' : (cmd === 'head' ? lines.slice(0, n) : lines.slice(-n)).join('\n'))
    }
    if (cmd === 'wc') {
      const flag = ['-l', '-w', '-c'].includes(param) ? args.shift() : ''
      const data = source(args)
      const counts = [
        data ? data.split('\n').length : 0,
        data.match(/\S+/g)?.length ?? 0,
        new TextEncoder().encode(data).length,
      ]
      return out(flag ? String(counts[['-l', '-w', '-c'].indexOf(flag)]) : counts.join('  '))
    }
    if (cmd === 'sort' || cmd === 'uniq') {
      const lines = source(args).split('\n')
      return out(
        (cmd === 'sort' ? lines.sort() : lines.filter((s, i) => s !== lines[i - 1])).join('\n'),
      )
    }
    if (cmd === 'history')
      return out(session.history.map((s, i) => String(i + 1).padStart(3) + '  ' + s).join('\n'))
    if (cmd === 'date') return out(new Date().toString())
    if (cmd === 'ps') return out(runtime.running.map((id) => labels[id] + '  /  ' + id).join('\n'))
    if (cmd === 'which')
      return commands.includes(param) ? out('/usr/bin/' + param) : bad(param + ' not found')
    if (cmd === 'theme') {
      const theme = themes.find((t) => t === param)
      if (theme) session.theme = theme
      return out('Theme: ' + session.theme + '   ·   ' + themes.join('  '))
    }
    const uptime = Math.floor(runtime.uptime / 60) + 'm ' + Math.floor(runtime.uptime % 60) + 's'
    if (cmd === 'uptime') return out('up ' + uptime)
    if (cmd === 'neofetch')
      return out(
        [
          '   ╭────────╮    visitor@moshe',
          '   │  >_    │    OS       Portfolio OS',
          '   │        │    Shell    Portfolio shell',
          '   ╰───┬┬───╯    Display  ' + runtime.size,
          '      ────       Uptime   ' + uptime,
          '                 Apps     ' + runtime.running.length + ' open',
          '                 Theme    ' + session.theme,
        ].join('\n'),
      )
    return bad('zsh: command not found: ' + name + '\nType help to see available commands.')
  }
  try {
    const { tokens, target, append } = tokenize(text)
    let result: Result | undefined
    for (const args of tokens) {
      const next: Result = run(args, result?.output)
      if (next.error) return next
      if ((next.open || next.effect) && (tokens.length > 1 || target !== undefined))
        return bad('This command needs its own prompt.')
      result = next
    }
    if (!result) return out('')
    if (target !== undefined) {
      write(target, result.output, append)
      return out('')
    }
    return result
  } catch (error) {
    return bad(error instanceof Error ? error.message : 'Could not run command')
  }
}
