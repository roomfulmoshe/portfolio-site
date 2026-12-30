import { it, expect } from 'vitest'
import { deal, initial, insure, act, draws, total, dealerStep, can } from './engine'
const cards = (s: string) => s.split(' ').map((rank) => ({ rank, suit: '♠' }))
it('pushes two naturals', () => {
  const t = insure(deal(initial, cards('A A K J')), false)
  expect(t.hands[0].outcome).toBe('Push')
  expect(t.bank).toBe(1000)
})
it('pays 3 to 2 and accounts for insurance on either outcome', () => {
  expect(deal(initial, cards('A 5 Q 5')).bank).toBe(1075)
  expect(insure(deal(initial, cards('9 A 10 K')), true).bank).toBe(1000)
  expect(insure(deal(initial, cards('A A 10 9')), true).bank).toBe(1050)
})
it('handles soft totals', () => {
  expect(draws(cards('A A 5'))).toBe(true)
  expect(draws(cards('10 7'))).toBe(false)
  expect(total(cards('A A K')).score).toBe(12)
})
it('supports a split and double and pays each hand separately', () => {
  let t = act(deal(initial, cards('8 10 8 8 3 9 10')), 'Split')
  expect(can(t, 'Split')).toBe(false)
  t = act(t, 'Double')
  expect(t.current).toBe(1)
  t = dealerStep(act(t, 'Stand'))
  expect(t.bank).toBe(1050)
  expect(t.net).toBe(50)
})
