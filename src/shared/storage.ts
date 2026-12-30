import { useState, useEffect } from 'react'
const key = (id: string) => 'moshe.v2.' + id
export function read<T>(id: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key(id)) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function write(id: string, value: unknown) {
  try {
    localStorage.setItem(key(id), JSON.stringify(value))
  } catch {
    /* Storage can be disabled in private windows. */
  }
}
export function useSaved<T>(id: string, initial: T) {
  const [value, set] = useState<T>(() => read(id, initial))
  useEffect(() => write(id, value), [id, value])
  return [value, set] as const
}
