import type { Dataset } from '@/core/types'
import { formatDate } from '@/lib/format'

/** One item in a ranked list (an artist, a track or a channel) with its weight on that side. */
export interface CompareItem {
  key: string
  name: string
  sub?: string
  value: number
}

export type StatKey = 'ms' | 'plays' | 'videos' | 'items' | 'tracks' | 'activeDays'

/**
 * One side of a comparison: a whole export, or one year of an export. Everything the compare
 * page needs is normalised here, so the page works the same for Spotify and YouTube.
 */
export interface CompareSide {
  id: string
  /** Dataset id this side comes from. */
  datasetId: string
  label: string
  range: string
  year: number | null
  stats: Partial<Record<StatKey, number>>
  /** Artists (Spotify) or channels (YouTube), best first. */
  items: CompareItem[]
  /** Tracks (Spotify only). */
  tracks?: CompareItem[]
  /** Time per hour of day, only for whole exports. */
  hours?: number[]
  sample: boolean
}

const norm = (s: string) => s.trim().toLocaleLowerCase()

function sumMonths<T extends { key: string }>(months: T[], year: number, by: (m: T) => number) {
  return months.filter((m) => m.key.startsWith(`${year}-`)).reduce((s, m) => s + by(m), 0)
}

/** Every side a dataset can offer: the whole export first, then each year, newest first. */
export function sidesOf(d: Dataset): CompareSide[] {
  const base = { datasetId: d.id, sample: d.source === 'sample' }
  if (d.platform === 'spotify') {
    const s = d.summary
    const items = (key: string) =>
      (s.top[key]?.artists ?? []).map((a) => ({ key: norm(a.name), name: a.name, value: a.ms }))
    const tracks = (key: string) =>
      (s.top[key]?.tracks ?? []).map((t) => ({
        key: `${norm(t.name)}\u0000${norm(t.sub ?? '')}`,
        name: t.name,
        sub: t.sub,
        value: t.ms,
      }))
    const all: CompareSide = {
      ...base,
      id: `${d.id}:all`,
      label: d.label,
      range: `${formatDate(s.first)} – ${formatDate(s.last)}`,
      year: null,
      stats: {
        ms: s.totals.ms,
        plays: s.totals.plays,
        items: s.totals.artists,
        tracks: s.totals.tracks,
        activeDays: s.totals.activeDays,
      },
      items: items('all'),
      tracks: tracks('all'),
      hours: s.hours,
    }
    const years = [...s.years].reverse().map<CompareSide>((y) => ({
      ...base,
      id: `${d.id}:${y.year}`,
      label: `${y.year} · ${d.label}`,
      range: String(y.year),
      year: y.year,
      stats: { ms: y.ms, plays: y.plays },
      items: items(String(y.year)),
      tracks: tracks(String(y.year)),
    }))
    return [all, ...years]
  }
  if (d.platform === 'youtube') {
    const s = d.summary
    const items = (key: string) =>
      (s.top[key] ?? []).map((c) => ({ key: norm(c.name), name: c.name, value: c.estMs }))
    const all: CompareSide = {
      ...base,
      id: `${d.id}:all`,
      label: d.label,
      range: `${formatDate(s.first)} – ${formatDate(s.last)}`,
      year: null,
      stats: { ms: s.totals.estMs, videos: s.totals.videos, items: s.totals.channels },
      items: items('all'),
      hours: s.hours,
    }
    const years = [...s.years].reverse().map<CompareSide>((y) => ({
      ...base,
      id: `${d.id}:${y.year}`,
      label: `${y.year} · ${d.label}`,
      range: String(y.year),
      year: y.year,
      stats: { ms: sumMonths(s.months, y.year, (m) => m.estMs), videos: y.videos },
      items: items(String(y.year)),
    }))
    return [all, ...years]
  }
  return []
}

/**
 * How alike two ranked lists are, 0..1: each item's share of its own side, summed over the items
 * both sides have, taking the smaller share. Identical lists give 1, nothing shared gives 0.
 */
export function matchScore(a: CompareItem[], b: CompareItem[]): number {
  const shares = (l: CompareItem[]) => {
    const total = l.reduce((s, i) => s + Math.max(0, i.value), 0)
    const m = new Map<string, number>()
    if (!total) return m
    for (const i of l) m.set(i.key, (m.get(i.key) ?? 0) + Math.max(0, i.value) / total)
    return m
  }
  const sa = shares(a)
  const sb = shares(b)
  let score = 0
  for (const [k, x] of sa) score += Math.min(x, sb.get(k) ?? 0)
  return Math.min(1, score)
}

export interface SharedItem {
  key: string
  name: string
  sub?: string
  /** 1-based rank on each side. */
  rankA: number
  rankB: number
  valueA: number
  valueB: number
}

export interface ListDiff {
  shared: SharedItem[]
  onlyA: (CompareItem & { rank: number })[]
  onlyB: (CompareItem & { rank: number })[]
}

type Ranks = Map<string, { item: CompareItem; rank: number }>

function ranksOf(l: CompareItem[]): Ranks {
  const m: Ranks = new Map()
  l.forEach((item, i) => {
    if (!m.has(item.key)) m.set(item.key, { item, rank: i + 1 })
  })
  return m
}

/** Splits two ranked lists into what both have (best combined rank first) and what only one has. */
export function diffLists(a: CompareItem[], b: CompareItem[]): ListDiff {
  const ra = ranksOf(a)
  const rb = ranksOf(b)
  const shared: SharedItem[] = []
  for (const [k, x] of ra) {
    const y = rb.get(k)
    if (y)
      shared.push({
        key: k,
        name: x.item.name,
        sub: x.item.sub,
        rankA: x.rank,
        rankB: y.rank,
        valueA: x.item.value,
        valueB: y.item.value,
      })
  }
  shared.sort((p, q) => p.rankA + p.rankB - (q.rankA + q.rankB) || p.rankA - q.rankA)
  const only = (from: Ranks, other: Ranks) =>
    [...from.entries()]
      .filter(([k]) => !other.has(k))
      .map(([, x]) => ({ ...x.item, rank: x.rank }))
      .sort((p, q) => p.rank - q.rank)
  return { shared, onlyA: only(ra, rb), onlyB: only(rb, ra) }
}

/** Relative change from a to b (0.25 = 25 % more on b). Null when a is zero or either is missing. */
export function change(a: number | undefined, b: number | undefined): number | null {
  if (a === undefined || b === undefined || a === 0) return null
  return (b - a) / a
}

/** A plain phrase for a match score. */
export function matchWord(score: number): string {
  if (score >= 0.6) return 'Almost the same taste'
  if (score >= 0.35) return 'A lot in common'
  if (score >= 0.15) return 'Some overlap'
  if (score > 0) return 'Very different'
  return 'Nothing in common'
}

/** The default pair: the two newest whole exports, or else the last two years of one export. */
export function defaultPair(sides: CompareSide[]): [string, string] | null {
  const wholes = sides.filter((s) => s.year === null)
  if (wholes.length >= 2) return [wholes[wholes.length - 2]!.id, wholes[wholes.length - 1]!.id]
  const years = sides.filter((s) => s.year !== null)
  if (years.length >= 2) return [years[1]!.id, years[0]!.id]
  if (sides.length >= 2) return [sides[0]!.id, sides[1]!.id]
  return null
}
