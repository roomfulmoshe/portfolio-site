import { useEffect, useState } from 'react'
import { BookOpen, Lightbulb } from 'lucide-react'
import { type GameProps, useScreen } from '../../app/context'
import { useSaved } from '../../shared/storage'
import { beep } from '../../shared/sound'
import Dialog from '../../components/Dialog'
import { act, can, deal, dealerStep, initial, insure, strategy, total, type Card } from './engine'
import './blackjack.css'
function Cards({ cards, hidden = false }: { cards: Card[]; hidden?: boolean }) {
  return (
    <div className="cards">
      {cards.map((c, i) =>
        hidden && i === 1 ? (
          <span className="card back" aria-label="Face down" key="hole">
            ✦
          </span>
        ) : (
          <span
            style={{ animationDelay: i * 50 + 'ms' }}
            key={c.rank + c.suit}
            className={'card ' + ('♥♦'.includes(c.suit) ? 'red' : '')}
            aria-label={c.rank + c.suit}
          >
            <b>{c.rank}</b>
            <i>{c.suit}</i>
            <strong>{c.suit}</strong>
          </span>
        ),
      )}
    </div>
  )
}
export default function Blackjack({ active }: GameProps) {
  const { sound } = useScreen()
  const [t, set] = useSaved('blackjack', initial)
  const [coach, toggle] = useSaved('coach', false)
  const [rules, show] = useState(false)
  const betting = t.stage === 'done' || t.stage === 'bet'
  const reveal = t.stage === 'dealer' || t.stage === 'done'
  const refill = t.bank < 2
  useEffect(() => {
    if (!active || t.stage !== 'dealer' || rules) return
    const timer = setTimeout(() => {
      set(dealerStep)
      if (sound) beep(180, 0.1, 'triangle', 100)
    }, 620)
    return () => clearTimeout(timer)
  }, [active, t.stage, t.dealer, set, sound, rules])
  const record = t.record
  return (
    <div className="game blackjack">
      <div className="casino">
        <div className="bank">
          <div>
            <small>Play chips</small>
            <b>{t.bank.toLocaleString('en-US')}</b>
          </div>
          <div className="record">
            {record.won} W · {record.lost} L · {record.tied} P
          </div>
          <button aria-label="Strategy hints" aria-pressed={coach} onClick={() => toggle(!coach)}>
            <Lightbulb />
          </button>
          <button aria-label="Table rules" onClick={() => show(true)}>
            <BookOpen />
          </button>
        </div>
        <div className="felt">
          {t.stage === 'bet' ? (
            <div className="opening">
              <div className="fan">
                <Cards
                  cards={[
                    { suit: '♣', rank: 'K' },
                    { suit: '♥', rank: 'A' },
                  ]}
                />
              </div>
              <h1>Blackjack</h1>
              <div>BLACKJACK PAYS 3 TO 2</div>
              <small>Dealer hits soft 17</small>
            </div>
          ) : (
            <>
              <div className="hand">
                <div>Dealer · {total(reveal ? t.dealer : t.dealer.slice(0, 1)).score}</div>
                <Cards cards={t.dealer} hidden={!reveal} />
              </div>
              <div role="status" className="table-status">
                {t.stage === 'dealer'
                  ? 'Dealer plays'
                  : t.stage === 'done'
                    ? t.hands.map((h) => h.outcome).join(' · ') +
                      '  ' +
                      (t.net > 0 ? '+' : '') +
                      t.net
                    : t.stage === 'insurance'
                      ? 'Dealer shows an ace'
                      : coach
                        ? 'Suggested play · ' + strategy(t)
                        : 'Your turn'}
              </div>
              <div className="hands">
                {t.hands.map((h, i) => (
                  <div
                    key={i}
                    className={'hand ' + (t.stage === 'player' && i === t.current ? 'current' : '')}
                  >
                    <Cards cards={h.cards} />
                    <div>
                      {t.hands.length > 1 ? 'Hand ' + (i + 1) : 'You'} · {total(h.cards).score}{' '}
                      <small>Bet {h.bet}</small>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="table-actions">
          {betting ? (
            refill ? (
              <button
                className="action"
                onClick={() => set({ ...initial, record: t.record, rounds: t.rounds })}
              >
                Refill 1,000 play chips
              </button>
            ) : (
              <>
                <div className="chips">
                  {[2, 10, 50, 100].map((n) => (
                    <button
                      key={n}
                      aria-label={'Bet ' + n}
                      aria-pressed={n === t.bet}
                      disabled={n > t.bank}
                      onClick={() => set({ ...t, bet: n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  disabled={t.bet > t.bank}
                  className="action"
                  onClick={() => {
                    set(deal(t))
                    if (sound) beep(380, 0.15, 'triangle', 140)
                  }}
                >
                  Deal · {t.bet}
                </button>
              </>
            )
          ) : t.stage === 'insurance' ? (
            <>
              <button onClick={() => set(insure(t, false))}>No insurance</button>
              <button
                className="action"
                disabled={t.bank < t.bet / 2}
                onClick={() => set(insure(t, true))}
              >
                Insure · {t.bet / 2}
              </button>
            </>
          ) : t.stage === 'player' ? (
            (['Hit', 'Stand', 'Double', 'Split'] as const).map((a) => (
              <button
                className={a === 'Hit' ? 'action' : ''}
                key={a}
                disabled={!can(t, a)}
                onClick={() => {
                  set(act(t, a))
                  if (sound) beep(260, 0.065, 'triangle', 110)
                }}
              >
                {a}
              </button>
            ))
          ) : (
            <small>Dealer hits soft 17</small>
          )}
        </div>
      </div>
      {active && rules && (
        <Dialog title="Table rules" close={() => show(false)}>
          <p>
            Get closer to 21 than the dealer without going over. Aces count as 1 or 11. Each hand
            uses a fresh deck and play chips only.
          </p>
          <p>
            Hit draws a card. Stand ends your turn. Double matches your bet for one more card. You
            can split equal ranks once. Split aces get one card each.
          </p>
          <p>
            The dealer hits soft 17. A natural blackjack pays 3 to 2. Matching totals push.
            Insurance costs half your bet and pays 2 to 1 if the dealer has blackjack.
          </p>
          <p>
            The lightbulb toggles practice suggestions. W, L and P count wins, losses and pushes.
          </p>
          <button className="action" onClick={() => show(false)}>
            Done
          </button>
        </Dialog>
      )}
    </div>
  )
}
