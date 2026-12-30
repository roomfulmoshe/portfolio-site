import {
  Terminal,
  FolderOpen,
  Mail,
  AtSign,
  BriefcaseBusiness,
  FileText,
  UserRound,
  Layers3,
  Gamepad2,
  ChessKnight,
  Spade,
  Zap,
  Home,
} from 'lucide-react'
import type { Id } from '../app/routes'
const icons = {
  home: Home,
  about: UserRound,
  terminal: Terminal,
  projects: FolderOpen,
  skills: Layers3,
  experience: BriefcaseBusiness,
  resume: FileText,
  contact: Mail,
  email: AtSign,
  games: Gamepad2,
  chess: ChessKnight,
  blackjack: Spade,
  'neon-cycles': Zap,
}
export function Icon({ id }: { id: Id }) {
  const Glyph = id in icons ? icons[id as keyof typeof icons] : null
  return (
    <span aria-hidden="true" className={'app-icon icon-' + id}>
      {Glyph ? (
        <Glyph strokeWidth={1.85} />
      ) : id === '2048' ? (
        <b>2048</b>
      ) : (
        <svg viewBox="0 0 32 32">
          <path fill="#6afcfe" d="M16 1 29 28 16 21 3 28Z" />
          <path fill="#32216e" d="M16 9 20 20 16 18 12 20Z" />
          <path fill="#fa71ff" d="M13 23 16 31 19 23 16 22Z" />
        </svg>
      )}
    </span>
  )
}
export function Apple() {
  return (
    <svg width="17" height="20" viewBox="0 0 30 36" fill="currentColor" aria-hidden="true">
      <path d="M15 8C14.6 4.8 18 .7 22.2.2 22.5 4.4 19 8 15 8ZM28 12c-2.9 1.9-4.1 4.5-3.7 7.4.3 3 2 5 5 6.4-1.5 4.1-4.7 9.6-8.1 9.6-2.1 0-3.6-1.5-6.3-1.5s-4.2 1.5-6 1.5C5.1 35.4 0 26.5 0 19.2 0 12.9 4 8.5 9.1 8.5c2.4 0 4.7 1.6 6 1.6 1.6 0 4.1-1.8 6.4-1.8 2.7 0 5.1 1.3 6.5 3.7Z" />
    </svg>
  )
}
