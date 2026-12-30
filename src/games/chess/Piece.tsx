import type { Piece as PieceType } from 'chess.js'
export function Definitions() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <g id="chess-p">
          <path d="M9 34Q9 29 15 25Q10 21 17 16A7 7 0 1 1 27 16Q34 21 29 25Q35 29 35 34Z" />
          <path d="M8 34H36L37 39H7Z" />
        </g>
        <g id="chess-r">
          <path d="M8 5H14V10H19V5H25V10H30V5H36V15L31 19V30L36 34H8L13 30V19L8 15Z" />
          <path d="M8 34H36L38 39H6Z" />
          <path d="M13 19H31M13 30H31M8 15H36" stroke="var(--chess-detail)" strokeWidth="1.8" />
        </g>
        <g id="chess-n">
          <path d="M8 34Q10 29 19 24L22 17L16 23L11 24L8 27L4 23L8 16L14 10L13 4L19 7L24 4L25 8Q36 11 36 34Z" />
          <path d="M7 34H36L38 39H6Z" />
          <circle cx="14" cy="15" r="1.7" fill="var(--chess-detail)" stroke="none" />
          <path d="M25 11Q32 17 31 30" stroke="var(--chess-detail)" fill="none" strokeWidth="1.7" />
        </g>
        <g id="chess-b">
          <circle cx="22" cy="6" r="3" />
          <path d="M14 28Q4 20 22 8Q40 20 30 28L33 33H11Z" />
          <path d="M10 33H34L38 39H6Z" />
          <path d="M25 12L19 21M14 28H30" stroke="var(--chess-detail)" strokeWidth="2" />
        </g>
        <g id="chess-q">
          <path d="M11 29L5 10L15 20L13 7L21.8 19L22 5L28 19L32 7L31 20L39 10L33 29L35 34H9Z" />
          <path d="M8 34H36L38 39H6Z" />
          <circle cx="5" cy="10" r="2.2" />
          <circle cx="13" cy="7" r="2.2" />
          <circle cx="22" cy="5" r="2.2" />
          <circle cx="32" cy="7" r="2.2" />
          <circle cx="39" cy="10" r="2.2" />
          <path d="M11 28H33" stroke="var(--chess-detail)" strokeWidth="2" />
        </g>
        <g id="chess-k">
          <path d="M22 2V12M18 6H26" strokeWidth="3" />
          <path d="M11 29Q-3 10 14 14L18 17Q13 10 22 10Q31 10 26 17Q44 6 36 24L33 29L35 34H9Z" />
          <path d="M8 34H36L38 39H6Z" />
          <path
            d="M11 29Q22 26 33 29M22 13V24"
            fill="none"
            stroke="var(--chess-detail)"
            strokeWidth="1.8"
          />
        </g>
      </defs>
    </svg>
  )
}
export function Piece({ piece }: { piece: PieceType }) {
  return (
    <svg className={'chess-piece ' + piece.color} viewBox="0 0 44 44" aria-hidden="true">
      <use href={'#chess-' + piece.type} />
    </svg>
  )
}
