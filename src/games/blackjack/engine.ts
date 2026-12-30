export type Card = { rank: string; suit: string }
export type Hand = { cards: Card[]; bet: number; outcome?: string }
type Stage = 'bet' | 'insurance' | 'player' | 'dealer' | 'done'
export type Table = {
  stage: Stage
  deck: Card[]
  hands: Hand[]
  dealer: Card[]
  current: number
  bank: number
  bet: number
  insurance: number
  net: number
  rounds: number
  record: { won: number; lost: number; tied: number }
}
export const initial: Table = {
  stage: 'bet',
  deck: [],
  hands: [],
  dealer: [],
  current: 0,
  bank: 1000,
  bet: 50,
  insurance: 0,
  net: 0,
  rounds: 0,
  record: { won: 0, lost: 0, tied: 0 },
}
export function shuffle() {
  const deck = ['♠', '♦', '♥', '♣'].flatMap((suit) =>
    'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ').map((rank) => ({ suit, rank })),
  )
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
function value(c: Card) {
  return c.rank === 'A' ? 1 : Number(c.rank) || 10
}
export function total(cards: Card[]) {
  const base = cards.reduce((n, c) => n + value(c), 0)
  const soft = base <= 11 && cards.some((c) => c.rank === 'A')
  return { score: base + (soft ? 10 : 0), soft }
}
const natural = (cards: Card[]) => cards.length === 2 && total(cards).score === 21
export const draws = (cards: Card[]) => {
  const t = total(cards)
  return t.score < 17 || (t.score === 17 && t.soft)
}
function settle(t: Table): Table {
  const d = total(t.dealer).score
  let paid = t.insurance && natural(t.dealer) ? t.insurance * 3 : 0
  const record = { ...t.record }
  const hands = t.hands.map((h) => {
    const p = total(h.cards).score,
      blackjack = t.hands.length === 1 && natural(h.cards)
    const outcome =
      p > 21
        ? 'Bust'
        : natural(t.dealer)
          ? blackjack
            ? 'Push'
            : 'Dealer blackjack'
          : blackjack
            ? 'Blackjack'
            : d > 21
              ? 'Dealer bust'
              : p === d
                ? 'Push'
                : p > d
                  ? 'Win'
                  : 'Dealer wins'
    const mult =
      outcome === 'Blackjack'
        ? 2.5
        : outcome === 'Push'
          ? 1
          : ['Win', 'Dealer bust'].includes(outcome)
            ? 2
            : 0
    paid += h.bet * mult
    record[mult > 1 ? 'won' : mult ? 'tied' : 'lost']++
    return { ...h, outcome }
  })
  return {
    ...t,
    hands,
    record,
    rounds: t.rounds + 1,
    stage: 'done',
    bank: t.bank + paid,
    net: paid - t.insurance - hands.reduce((n, h) => n + h.bet, 0),
  }
}
function peek(t: Table): Table {
  return natural(t.dealer) || natural(t.hands[0].cards) ? settle(t) : { ...t, stage: 'player' }
}
export function deal(t: Table, deck = shuffle()): Table {
  if (!['bet', 'done'].includes(t.stage) || t.bank < t.bet || t.bet < 2) return t
  const [a, b, c, d, ...rest] = deck
  const next: Table = {
    ...t,
    bank: t.bank - t.bet,
    current: 0,
    hands: [{ cards: [a, c], bet: t.bet }],
    dealer: [b, d],
    deck: rest,
    insurance: 0,
    stage: 'insurance',
    net: 0,
  }
  return b.rank === 'A' ? next : peek(next)
}
export function insure(t: Table, buy: boolean) {
  if (t.stage !== 'insurance' || (buy && t.bank < t.bet / 2)) return t
  const insurance = buy ? t.bet / 2 : 0
  return peek({ ...t, insurance, bank: t.bank - insurance })
}
export type Action = 'Hit' | 'Stand' | 'Double' | 'Split'
export function can(t: Table, a: Action) {
  if (t.stage !== 'player') return false
  const h = t.hands[t.current]
  if (a === 'Hit' || a === 'Stand') return true
  if (h.cards.length !== 2 || t.bank < h.bet) return false
  return a === 'Double' || (t.hands.length === 1 && h.cards[0].rank === h.cards[1].rank)
}
function nextHand(t: Table, start: number): Table {
  const next = t.hands.findIndex((h, i) => i >= start && total(h.cards).score < 21)
  if (next >= 0) return { ...t, current: next }
  if (t.hands.every((h) => total(h.cards).score > 21)) return settle(t)
  return { ...t, stage: 'dealer' }
}
export function act(table: Table, a: Action): Table {
  if (!can(table, a)) return table
  const t = structuredClone(table),
    hand = t.hands[t.current]
  if (a === 'Split') {
    t.bank -= hand.bet
    t.hands = hand.cards.map((c) => ({ bet: hand.bet, cards: [c, t.deck.shift()!] }))
    return hand.cards[0].rank === 'A' ? { ...t, stage: 'dealer' } : nextHand(t, 0)
  }
  if (a === 'Double') {
    t.bank -= hand.bet
    hand.bet *= 2
  }
  if (a !== 'Stand') hand.cards.push(t.deck.shift()!)
  if (a === 'Hit' && total(hand.cards).score < 21) return t
  return nextHand(t, t.current + 1)
}
export function dealerStep(t: Table): Table {
  if (t.stage !== 'dealer') return t
  if (!draws(t.dealer)) return settle(t)
  return { ...t, dealer: [...t.dealer, t.deck[0]], deck: t.deck.slice(1) }
}
export function strategy(t: Table) {
  const h = t.hands[t.current],
    up = t.dealer[0].rank === 'A' ? 11 : value(t.dealer[0])
  const { score, soft } = total(h.cards)
  const double = (fallback: Action = 'Hit') => (can(t, 'Double') ? 'Double' : fallback)
  if (can(t, 'Split')) {
    const rank = value(h.cards[0])
    if (
      [1, 8].includes(rank) ||
      (rank === 9 && up !== 7 && up <= 9) ||
      ([2, 3, 7].includes(rank) && up <= 7) ||
      (rank === 6 && up <= 6) ||
      (rank === 4 && [5, 6].includes(up))
    )
      return 'Split'
  }
  if (soft) {
    if (score >= 19) return score === 19 && up === 6 ? double('Stand') : 'Stand'
    if (score === 18) return up <= 6 ? double('Stand') : up <= 8 ? 'Stand' : 'Hit'
    return up <= 6 && up >= (score === 17 ? 3 : score >= 15 ? 4 : 5) ? double() : 'Hit'
  }
  if (score >= 17) return 'Stand'
  if (score > 11) return up <= 6 && (score >= 13 || up >= 4) ? 'Stand' : 'Hit'
  if (score === 11 || (score === 10 && up <= 9) || (score === 9 && up >= 3 && up <= 6))
    return double()
  return 'Hit'
}
