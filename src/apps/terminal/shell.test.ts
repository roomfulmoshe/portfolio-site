import { it, expect } from 'vitest'
import { initialSession, execute, complete } from './shell'
function fixture() {
  const session = initialSession()
  return {
    session,
    run: (text: string) =>
      execute(session, text, { size: '1440 × 900', uptime: 122, running: ['terminal'] }),
  }
}
it('keeps portfolio output inside Terminal until a visitor requests a window', () => {
  const { run } = fixture()
  for (const name of [
    'about',
    'projects',
    'skills',
    'resume',
    'contact',
    'experience',
    'education',
    'games',
  ]) {
    const result = run(name)
    expect(result.error).toBeUndefined()
    expect(result.open).toBeUndefined()
    expect(result.output.length).toBeGreaterThan(50)
  }
  expect(run('open projects').open).toBe('projects')
  expect(run('open resume.pdf').open).toBe('resume')
  expect(run('play neon cycles').open).toBe('neon-cycles')
  expect(run('play about').error).toBe(true)
  expect(run('projects inkwell').output).toContain('Constellations')
})
it('supports relative paths, home, previous directory, tab completion and filters', () => {
  const { run, session } = fixture()
  run('cd projects')
  expect(run('pwd').output).toBe('/Users/visitor/projects')
  expect(complete(session, 'cat ink').value).toBe('cat inkwell.md')
  expect(run('cat inkwell.md | grep -i "vector rag" | wc -l').output).toBe('2')
  expect(run('cat ../about.txt | head -n 1').output).toContain('AI Engineer')
  run('cd ~/games')
  run('cd -')
  expect(run('ls').output).toContain('portfolio.md')
  expect(run('!!').output).toContain('inkwell.md')
  expect(run('cat "../about.txt" | grep -i "citibank"').output).toContain('Citibank')
})
it('limits writes to the session notes directory', () => {
  const { run } = fixture()
  run('echo "one | two" > ~/notes/test')
  run('echo three >> notes/test')
  expect(run('cat notes/test').output).toBe('one | two\nthree')
  expect(run('echo hi > ~/notes/../resume.txt').error).toBe(true)
  expect(run('rm ./projects/portfolio.md').error).toBe(true)
  expect(run('cat projects/portfolio.md').output).toContain('Portfolio OS')
  run('rm notes/test')
  expect(run('cat notes/test').error).toBe(true)
  expect(run('echo "unfinished').error).toBe(true)
  expect(run('echo test |').error).toBe(true)
  expect(run('constructor').error).toBe(true)
})
