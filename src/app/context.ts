import { createContext, useContext } from 'react'
import type { Id, AppId } from './routes'
export type Screen = {
  phone: boolean
  running: AppId[]
  switchApps: () => void
  open: (id: Id) => void
  sound: boolean
  reduced: boolean
}
export const ScreenContext = createContext<Screen | null>(null)
export function useScreen() {
  return useContext(ScreenContext)!
}
export type GameProps = { active: boolean }
