export const puffinPath = '/games/?play=puffin-post'

export function PuffinIcon() {
  return (
    <span className="app-icon icon-puffin" aria-hidden="true">
      <Puffin />
    </span>
  )
}

export const scarves = [
  { name: 'Poppy', color: '#ff4939', cost: 0 },
  { name: 'Sunshine', color: '#ffbf19', cost: 5 },
  { name: 'Mint', color: '#12d9ac', cost: 15 },
  { name: 'Orchid', color: '#b38aff', cost: 35 },
]
export function Puffin({ color = scarves[0].color }: { color?: string }) {
  return (
    <svg
      viewBox="-78 -52 156 104"
      fill="none"
      stroke="#102b48"
      strokeWidth="4.5"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {/* Far wing, tail and trailing feet */}
      <path fill="#243e5d" d="M-23 0Q-29-25-15-40Q-6-32-2-16L9 1Z" />
      <path fill="#ff8531" d="M-27 16Q-35 26-48 29L-43 35L-48 41Q-28 41-19 27Z" />
      <path fill="#254869" d="M-20 4L-54-10L-49 2L-54 6L-31 16Z" />
      <g className="post-ribbon">
        <path
          fill={color}
          d="M-7-8Q-21-29-43-26Q-58-22-70-30L-65-19L-73-12Q-60-5-43-11Q-24-18-12 4Z"
        />
        <path d="M-55-23L-55-11" stroke="#fff3d9" strokeWidth="4" />
      </g>
      {/* Midnight plumage and a warm, white chest */}
      <path
        fill="#183853"
        d="M-35 6Q-33-10-17-16Q-9-43 17-42Q43-43 50-13Q57 9 38 24Q23 42-5 37Q-32 34-35 6Z"
      />
      <path d="M-8-26Q5-44 27-36" stroke="#467499" strokeWidth="4" />
      <path
        fill="#fff9e9"
        stroke="none"
        d="M-25 19Q-17 29-14 5Q-8-7 6-9L43-7Q51 17 23 31Q-3 43-25 19Z"
      />
      <path fill="#b9dbea" stroke="none" d="M-25 19Q-10 29 21 29Q-6 44-25 19Z" />
      <path fill={color} d="M-23-14Q-4 5 31 6L26 16Q-10 15-28-5Z" />
      <path d="M-14-3Q-2 5 15 7" stroke="#fff" opacity=".35" strokeWidth="3" />
      <path fill="#fff9e9" stroke="none" d="M-3-4C-2-31 17-36 34-27Q48-17 47-4L33 9Q12 11-3-4Z" />
      <path fill="#ffab85" stroke="none" d="M6-5a7 4 0 1 0 14 0a7 4 0 1 0-14 0" />
      <ellipse cx="25" cy="-15" rx="6.7" ry="8.2" fill="#10243e" stroke="none" />
      <circle cx="27" cy="-18" r="2.5" fill="white" stroke="none" />
      {/* Bill */}
      <path fill="#ff7932" d="M43-20Q58-20 70 2Q55 14 33 7Q31-4 43-20Z" />
      <path fill="#ffcb42" stroke="none" d="M44-18L52-15Q44-4 45 7L35 5Q34-4 44-18Z" />
      <path d="M37 0Q52 5 68 2" strokeWidth="3" />
      <path fill="#ffe298" stroke="none" d="M53-13L62-4L51-8Z" />
      {/* Near wing */}
      <g className="post-wing">
        <path
          fill="#254c70"
          d="M-8 14Q-15-4-47-5Q-47 5-41 8L-43 11Q-39 17-33 17L-34 20Q-18 29-8 14Z"
        />
        <path stroke="#5385a7" strokeWidth="3" d="M-39 0Q-26 0-18 8" />
      </g>
    </svg>
  )
}
