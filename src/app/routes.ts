export const labels = {
  home: 'Home',
  terminal: 'Terminal',
  about: 'About',
  skills: 'Skills',
  projects: 'Projects',
  experience: 'Experience',
  resume: 'Résumé',
  contact: 'Contact',
  email: 'Email',
  games: 'Arcade',
  chess: 'Chess',
  blackjack: 'Blackjack',
  'vector-storm': 'Vector Storm',
  'neon-cycles': 'Neon Cycles',
  '2048': '2048',
} as const
export type Id = keyof typeof labels
export type AppId = Exclude<Id, 'home'>
export const games = [
  'chess',
  'vector-storm',
  'blackjack',
  'neon-cycles',
  '2048',
] as const satisfies readonly AppId[]
export const ids = Object.keys(labels) as Id[]
export const apps = ids.filter((id): id is AppId => id !== 'home')
export function path(id: Id) {
  return id === 'home' ? '/' : (games.some((g) => g === id) ? '/games/' : '/') + id + '/'
}
export const legacy: Record<string, Id> = {
  'mobile.html': 'home',
  'index.html': 'home',
  'game.html': 'vector-storm',
  'chess.html': 'chess',
  '2048.html': '2048',
  'black_jack.html': 'blackjack',
  'tron.html': 'neon-cycles',
}
export const routes = ids.map((id) => ({ path: path(id), id }))
export const domain = 'moshe-shtaygrud.com'
export const pageTitle = (id: Id) =>
  id === 'home' ? 'Moshe Shtaygrud — AI Engineer' : labels[id] + ' — Moshe Shtaygrud'
