import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/jetbrains-mono'
import type { CSSProperties, ReactNode } from 'react'
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'

/**
 * Unpacked intro: a short, quiet, vector-only product film. Every shape is drawn here in SVG/CSS
 * with the app's own palette; no screenshots, no stock footage, and all names are the app's
 * fictional sample data.
 */

export const FPS = 30

const C = {
  bg: '#f5f6f8',
  surface: '#ffffff',
  sunk: '#eceef2',
  fg: '#151821',
  muted: '#5a6172',
  faint: '#9aa1af',
  line: '#dde1e8',
  accent: '#0b7a75',
  accentBright: '#3cc2b9',
  accentSoft: '#ddf1ef',
  warm: '#d9642a',
  warmSoft: '#f8e6da',
}
const DISPLAY = '"Space Grotesk Variable", "Inter Variable", sans-serif'
const SANS = '"Inter Variable", sans-serif'
const MONO = '"JetBrains Mono Variable", monospace'

const OUT = Easing.bezier(0.16, 1, 0.3, 1)
const INOUT = Easing.bezier(0.65, 0, 0.35, 1)

// Scene timing in frames: [start, length]
const S = {
  hello: [0, 80],
  drop: [80, 125],
  stats: [205, 150],
  compare: [355, 170],
  privacy: [525, 120],
  beats: [645, 85],
  logo: [730, 95],
} as const
export const DURATION = 825

/** Scale unit: designs are drawn for a 1080 px short side. */
function useU() {
  const { width, height } = useVideoConfig()
  return Math.min(width, height) / 1080
}

function ramp(frame: number, a: number, b: number, easing = OUT) {
  return interpolate(frame, [a, b], [0, 1], {
    easing,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
}

/** Fade + rise + blur-in, the basic entrance used everywhere. */
function enter(frame: number, at: number, dur = 18, rise = 24): CSSProperties {
  const t = ramp(frame, at, at + dur)
  return {
    opacity: t,
    transform: `translateY(${(1 - t) * rise}px)`,
    filter: `blur(${(1 - t) * 10}px)`,
  }
}

/** Wraps a scene: fades in at the start, blurs and fades out at the end. */
function Scene({ len, children }: { len: number; children: ReactNode }) {
  const f = useCurrentFrame()
  const inT = ramp(f, 0, 14)
  const outT = ramp(f, len - 14, len, INOUT)
  return (
    <AbsoluteFill
      style={{
        opacity: inT * (1 - outT),
        filter: `blur(${outT * 12}px)`,
        transform: `scale(${1 - outT * 0.03})`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </AbsoluteFill>
  )
}

function Words({
  words,
  at,
  step = 7,
  size,
  colors = [],
}: {
  words: string[]
  at: number
  step?: number
  size: number
  colors?: (string | undefined)[]
}) {
  const f = useCurrentFrame()
  return (
    <div
      style={{
        display: 'flex',
        gap: size * 0.26,
        flexWrap: 'wrap',
        justifyContent: 'center',
        fontFamily: DISPLAY,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: -size * 0.035,
        color: C.fg,
        lineHeight: 1.05,
        maxWidth: '90%',
      }}
    >
      {words.map((w, i) => (
        <span
          key={w + i}
          style={{ ...enter(f, at + i * step, 20, size * 0.35), color: colors[i] ?? C.fg }}
        >
          {w}
        </span>
      ))}
    </div>
  )
}

function Title({ children, at = 0 }: { children: ReactNode; at?: number }) {
  const f = useCurrentFrame()
  const u = useU()
  return (
    <div
      style={{
        ...enter(f, at),
        fontFamily: DISPLAY,
        fontWeight: 600,
        fontSize: 64 * u,
        color: C.fg,
        letterSpacing: -2 * u,
        marginBottom: 44 * u,
        textAlign: 'center',
      }}
    >
      {children}
    </div>
  )
}

function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        background: C.surface,
        borderRadius: 28,
        border: `1px solid ${C.line}`,
        boxShadow: '0 30px 80px -30px rgba(10,20,30,0.28), 0 2px 8px rgba(10,20,30,0.05)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

function Icon({
  d,
  size,
  color,
  sw = 2,
}: {
  d: ReactNode
  size: number
  color: string
  sw?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {d}
    </svg>
  )
}
const MUSIC = (
  <>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="17" cy="16" r="3" />
  </>
)
const PLAY = (
  <>
    <rect x="2.5" y="5" width="19" height="14" rx="3.5" />
    <path d="m10 9.5 4.5 2.5-4.5 2.5z" fill={C.accent} />
  </>
)
const PEOPLE = (
  <>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" />
  </>
)

function LogoMark({ size, draw = 1 }: { size: number; draw?: number }) {
  const len = 60
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M3.5 7.75 12 3.25l8.5 4.5v8.5L12 20.75l-8.5-4.5z"
        stroke={C.accent}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - draw)}
      />
      <path
        d="m3.5 7.75 8.5 4.5 8.5-4.5M12 12.25v8.5"
        stroke={C.accent}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - draw)}
      />
      <path d="M12 3.25v4.5" stroke={C.warm} strokeWidth="2" strokeLinecap="round" opacity={draw} />
    </svg>
  )
}

/* ---------------------------------------------------------------- scenes */

function Hello() {
  const u = useU()
  return (
    <Scene len={S.hello[1]}>
      <Words words={['Your', 'data,']} at={6} size={150 * u} />
      <div style={{ height: 10 * u }} />
      <Words words={['unpacked.']} at={24} size={150 * u} colors={[C.accent]} />
    </Scene>
  )
}

function Drop() {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const u = useU()
  const fall = spring({ frame: f - 22, fps, config: { damping: 14, mass: 0.9 } })
  const landed = f > 40
  const flash = ramp(f, 38, 50)
  const zoneW = 640 * u
  const zoneH = 330 * u
  const chips = [
    { label: 'Spotify', d: MUSIC },
    { label: 'YouTube', d: PLAY },
    { label: 'Instagram', d: PEOPLE },
  ]
  return (
    <Scene len={S.drop[1]}>
      <Title>
        Drop your <span style={{ color: C.accent }}>export.</span>
      </Title>
      <div style={{ position: 'relative', width: zoneW, height: zoneH, ...enter(f, 6) }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 32 * u,
            border: `${3 * u}px dashed ${landed ? C.accent : C.line}`,
            background: `rgba(221,241,239,${flash * 0.8})`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: zoneW / 2 - 105 * u,
            top: interpolate(fall, [0, 1], [-520 * u, zoneH / 2 - 125 * u]),
            transform: `rotate(${interpolate(fall, [0, 1], [-14, 0])}deg)`,
          }}
        >
          <svg width={210 * u} height={250 * u} viewBox="0 0 210 250" overflow="visible">
            <defs>
              <filter id="sh" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow
                  dx="0"
                  dy="14"
                  stdDeviation="14"
                  floodColor="#0a141e"
                  floodOpacity="0.18"
                />
              </filter>
            </defs>
            <path
              d="M24 4h120l62 62v156a24 24 0 0 1-24 24H24A24 24 0 0 1 0 222V28A24 24 0 0 1 24 4z"
              fill="#fff"
              stroke={C.line}
              strokeWidth="2"
              filter="url(#sh)"
            />
            <path
              d="M144 4v38a24 24 0 0 0 24 24h38"
              fill={C.sunk}
              stroke={C.line}
              strokeWidth="2"
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={86 + (i % 2) * 14}
                y={24 + i * 16}
                width="14"
                height="10"
                rx="2"
                fill={C.faint}
              />
            ))}
            <rect x="74" y="112" width="62" height="40" rx="10" fill={C.accent} />
            <text
              x="105"
              y="139"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="20"
              fontWeight="700"
              fill="#fff"
            >
              ZIP
            </text>
            <text
              x="105"
              y="200"
              textAnchor="middle"
              fontFamily={MONO}
              fontSize="15"
              fill={C.muted}
            >
              my_data.zip
            </text>
          </svg>
        </div>
        <div
          style={{
            position: 'absolute',
            right: 26 * u,
            top: 26 * u,
            width: 56 * u,
            height: 56 * u,
            borderRadius: 999,
            background: C.accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${spring({ frame: f - 46, fps, config: { damping: 12 } })})`,
          }}
        >
          <Icon size={32 * u} color="#fff" sw={3} d={<path d="m5 12.5 4.5 4.5L19 7.5" />} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 18 * u, marginTop: 44 * u }}>
        {chips.map((c, i) => (
          <div
            key={c.label}
            style={{
              ...enter(f, 58 + i * 6, 18, 20),
              display: 'flex',
              alignItems: 'center',
              gap: 12 * u,
              padding: `${14 * u}px ${26 * u}px`,
              borderRadius: 999,
              background: C.surface,
              border: `1px solid ${C.line}`,
              fontFamily: SANS,
              fontWeight: 600,
              fontSize: 28 * u,
              color: C.fg,
              boxShadow: '0 10px 30px -14px rgba(10,20,30,0.2)',
            }}
          >
            <Icon size={30 * u} color={C.accent} d={c.d} />
            {c.label}
          </div>
        ))}
      </div>
    </Scene>
  )
}

const YEARS = [180, 420, 610, 560, 820, 990, 1240, 1592]
const ARTISTS = [
  ['Lumen Field', 1],
  ['Marrow & Vine', 0.78],
  ['Night Ferry', 0.61],
] as const

function Stats() {
  const f = useCurrentFrame()
  const u = useU()
  const { width, height } = useVideoConfig()
  const wide = width > height * 1.2
  const hours = Math.round(
    interpolate(f, [14, 70], [0, 6412], {
      easing: OUT,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const max = Math.max(...YEARS)
  const cardW = (wide ? 560 : 820) * u
  return (
    <Scene len={S.stats[1]}>
      <Title>
        Every play, <span style={{ color: C.accent }}>since day one.</span>
      </Title>
      <div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', gap: 28 * u }}>
        <Card
          style={{ ...enter(f, 8, 22, 40), width: cardW, padding: 44 * u, boxSizing: 'border-box' }}
        >
          <div style={{ fontFamily: MONO, fontSize: 20 * u, letterSpacing: 3 * u, color: C.muted }}>
            LISTENING TIME
          </div>
          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 600,
              fontSize: 116 * u,
              color: C.accent,
              letterSpacing: -4 * u,
              lineHeight: 1.1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {hours.toLocaleString('en-GB')}
          </div>
          <div style={{ fontFamily: SANS, fontSize: 28 * u, color: C.muted, marginBottom: 30 * u }}>
            hours of music
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 * u, height: 170 * u }}>
            {YEARS.map((v, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${(v / max) * 100 * ramp(f, 26 + i * 4, 56 + i * 4)}%`,
                  borderRadius: 8 * u,
                  background: i === YEARS.length - 1 ? C.accent : C.accentSoft,
                }}
              />
            ))}
          </div>
        </Card>
        <Card
          style={{
            ...enter(f, 22, 22, 40),
            width: cardW,
            padding: 44 * u,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              fontFamily: MONO,
              fontSize: 20 * u,
              letterSpacing: 3 * u,
              color: C.muted,
              marginBottom: 26 * u,
            }}
          >
            TOP ARTISTS · ALL TIME
          </div>
          {ARTISTS.map(([name, share], i) => (
            <div key={name} style={{ ...enter(f, 36 + i * 10), marginBottom: 30 * u }}>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: 32 * u,
                  fontWeight: 600,
                  color: C.fg,
                  marginBottom: 12 * u,
                }}
              >
                <span
                  style={{
                    fontFamily: MONO,
                    color: C.faint,
                    fontSize: 22 * u,
                    marginRight: 16 * u,
                  }}
                >
                  {i + 1}
                </span>
                {name}
              </div>
              <div
                style={{ height: 12 * u, borderRadius: 99, background: C.sunk, overflow: 'hidden' }}
              >
                <div
                  style={{
                    width: `${share * 100 * ramp(f, 40 + i * 10, 80 + i * 10)}%`,
                    height: '100%',
                    borderRadius: 99,
                    background: C.accentBright,
                  }}
                />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </Scene>
  )
}

function Compare() {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const u = useU()
  const r = 190 * u
  const join = spring({ frame: f - 26, fps, config: { damping: 18, mass: 1.2 } })
  const gap = interpolate(join, [0, 1], [r * 2.3, r * 0.9])
  const pct = Math.round(
    interpolate(f, [60, 104], [0, 70], {
      easing: OUT,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const lens = ramp(f, 48, 72)
  const shared = ['Lumen Field', 'Ines Moreau', 'Night Ferry']
  const w = r * 2 + r * 2.3 + 40 * u
  const h = r * 2 + 40 * u
  return (
    <Scene len={S.compare[1]}>
      <Title>
        Now, <span style={{ color: C.accent }}>compare.</span>
      </Title>
      <svg width={w} height={h} viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}>
        <defs>
          <clipPath id="lensA">
            <circle cx={-gap / 2} cy="0" r={r} />
          </clipPath>
        </defs>
        <circle
          cx={-gap / 2}
          cy="0"
          r={r}
          fill={C.accentSoft}
          stroke={C.accent}
          strokeWidth={3 * u}
          opacity={ramp(f, 8, 24)}
        />
        <circle
          cx={gap / 2}
          cy="0"
          r={r}
          fill={C.warmSoft}
          fillOpacity={0.85}
          stroke={C.warm}
          strokeWidth={3 * u}
          opacity={ramp(f, 14, 30)}
        />
        <circle
          cx={gap / 2}
          cy="0"
          r={r}
          fill={C.accent}
          clipPath="url(#lensA)"
          opacity={lens * 0.92}
        />
        <text
          x={-gap / 2 - r * 0.5}
          y={12 * u}
          textAnchor="middle"
          fontFamily={SANS}
          fontWeight={600}
          fontSize={36 * u}
          fill={C.accent}
          opacity={ramp(f, 14, 30)}
        >
          You
        </text>
        <text
          x={gap / 2 + r * 0.5}
          y={12 * u}
          textAnchor="middle"
          fontFamily={SANS}
          fontWeight={600}
          fontSize={36 * u}
          fill={C.warm}
          opacity={ramp(f, 20, 36)}
        >
          Friend
        </text>
        <text
          x="0"
          y={20 * u}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontWeight={700}
          fontSize={64 * u}
          fill="#fff"
          opacity={lens}
        >
          {pct}%
        </text>
      </svg>
      <div
        style={{
          ...enter(f, 70),
          fontFamily: SANS,
          fontSize: 30 * u,
          color: C.muted,
          marginTop: 18 * u,
        }}
      >
        taste match
      </div>
      <div style={{ display: 'flex', gap: 14 * u, marginTop: 30 * u }}>
        {shared.map((s, i) => (
          <div
            key={s}
            style={{
              ...enter(f, 96 + i * 7, 18, 18),
              padding: `${12 * u}px ${22 * u}px`,
              borderRadius: 999,
              background: C.surface,
              border: `1px solid ${C.line}`,
              fontFamily: SANS,
              fontSize: 26 * u,
              fontWeight: 600,
              color: C.fg,
            }}
          >
            {s}
          </div>
        ))}
      </div>
    </Scene>
  )
}

function Privacy() {
  const f = useCurrentFrame()
  const u = useU()
  const draw = ramp(f, 14, 50, INOUT)
  const cut = ramp(f, 56, 70)
  return (
    <Scene len={S.privacy[1]}>
      <Title>
        Nothing leaves <span style={{ color: C.accent }}>your device.</span>
      </Title>
      <div style={{ position: 'relative', width: 640 * u, height: 300 * u }}>
        <Card
          style={{
            ...enter(f, 6, 22, 30),
            position: 'absolute',
            left: 0,
            top: 20 * u,
            width: 360 * u,
            height: 260 * u,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              gap: 8 * u,
              padding: 18 * u,
              borderBottom: `1px solid ${C.line}`,
            }}
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{ width: 14 * u, height: 14 * u, borderRadius: 99, background: C.line }}
              />
            ))}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 190 * u,
            }}
          >
            <svg
              width={120 * u}
              height={120 * u}
              viewBox="0 0 24 24"
              fill="none"
              stroke={C.accent}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z"
                strokeDasharray="60"
                strokeDashoffset={60 * (1 - draw)}
              />
              <path
                d="m9 12 2 2 4-4"
                strokeDasharray="10"
                strokeDashoffset={10 * (1 - ramp(f, 44, 58))}
              />
            </svg>
          </div>
        </Card>
        <svg
          style={{ position: 'absolute', left: 360 * u, top: 0 }}
          width={280 * u}
          height={300 * u}
          viewBox="0 0 280 300"
        >
          <path
            d="M14 150 H200"
            stroke={C.faint}
            strokeWidth="4"
            strokeDasharray="2 14"
            strokeLinecap="round"
            opacity={ramp(f, 20, 34) * (1 - cut * 0.6)}
          />
          <g opacity={ramp(f, 24, 38) * (1 - cut * 0.55)} transform="translate(236 150)">
            <path
              d="M-30 14 a18 18 0 0 1 2 -36 a24 24 0 0 1 46 6 a16 16 0 0 1 0 30 z"
              fill={C.sunk}
              stroke={C.faint}
              strokeWidth="3"
            />
          </g>
          <g opacity={cut} transform={`translate(106 150) scale(${0.6 + cut * 0.4})`}>
            <circle r="26" fill={C.surface} stroke={C.warm} strokeWidth="4" />
            <path
              d="M-10 -10 L10 10 M10 -10 L-10 10"
              stroke={C.warm}
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
      <div
        style={{
          ...enter(f, 66),
          display: 'flex',
          alignItems: 'center',
          gap: 14 * u,
          marginTop: 30 * u,
          padding: `${14 * u}px ${28 * u}px`,
          borderRadius: 999,
          background: C.accentSoft,
          fontFamily: MONO,
          fontSize: 26 * u,
          color: C.accent,
          fontWeight: 600,
        }}
      >
        <span style={{ width: 12 * u, height: 12 * u, borderRadius: 99, background: C.accent }} />
        On device · 0 sent
      </div>
    </Scene>
  )
}

function Beats() {
  const u = useU()
  return (
    <Scene len={S.beats[1]}>
      <Words
        words={['Private.', 'Free.', 'Open', 'source.']}
        at={4}
        step={10}
        size={110 * u}
        colors={[undefined, undefined, C.accent, C.accent]}
      />
    </Scene>
  )
}

function LogoEnd() {
  const f = useCurrentFrame()
  const u = useU()
  return (
    <Scene len={S.logo[1] + 30}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 30 * u, ...enter(f, 0, 20, 10) }}>
        <LogoMark size={130 * u} draw={ramp(f, 0, 34, INOUT)} />
        <span
          style={{
            fontFamily: DISPLAY,
            fontWeight: 600,
            fontSize: 132 * u,
            letterSpacing: -5 * u,
            color: C.fg,
            ...enter(f, 10, 24, 0),
          }}
        >
          Unpacked
        </span>
      </div>
      <div
        style={{
          ...enter(f, 26),
          fontFamily: SANS,
          fontSize: 34 * u,
          color: C.muted,
          marginTop: 26 * u,
          textAlign: 'center',
          maxWidth: '86%',
        }}
      >
        Your Spotify, YouTube and Instagram data, privately.
      </div>
      <div
        style={{
          ...enter(f, 36),
          fontFamily: MONO,
          fontSize: 28 * u,
          color: C.accent,
          marginTop: 34 * u,
        }}
      >
        atuuuuuuu.github.io/unpacked
      </div>
    </Scene>
  )
}

const SCENES: [keyof typeof S, () => ReactNode][] = [
  ['hello', Hello],
  ['drop', Drop],
  ['stats', Stats],
  ['compare', Compare],
  ['privacy', Privacy],
  ['beats', Beats],
  ['logo', LogoEnd],
]

export function Intro() {
  const f = useCurrentFrame()
  // A barely moving soft gradient keeps the background from looking flat.
  const drift = Math.sin(f / 90) * 6
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(1200px 800px at ${50 + drift}% ${-10 + drift}%, #e7f4f2 0%, ${C.bg} 55%), ${C.bg}`,
      }}
    >
      {SCENES.map(([key, Comp]) => {
        const [from, len] = S[key]
        return (
          <Sequence key={key} from={from} durationInFrames={key === 'logo' ? DURATION - from : len}>
            <Comp />
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}
