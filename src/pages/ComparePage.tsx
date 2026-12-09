import { type ReactNode, type RefObject, useMemo, useRef, useState } from 'react'
import { useDatasets } from '@/app/data'
import { importFiles, loadSample, useImport } from '@/app/importer'
import { CompareIcon, UploadIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Segmented, Select } from '@/components/ui/controls'
import { EmptyState, Panel } from '@/components/ui/Panel'
import {
  type CompareItem,
  type CompareSide,
  change,
  defaultPair,
  diffLists,
  matchScore,
  matchWord,
  type StatKey,
  sidesOf,
} from '@/core/compare'
import { ACCEPT } from '@/features/import/DropZone'
import type { CardSpec } from '@/features/share/card'
import { ShareButton } from '@/features/share/ShareDialog'
import { cn } from '@/lib/cn'
import { formatDuration, formatHour, formatNumber, formatPercent } from '@/lib/format'
import { Footnote, Page } from './dashboard/common'

type Platform = 'spotify' | 'youtube'

const STATS: Record<Platform, { key: StatKey; label: string; time?: boolean }[]> = {
  spotify: [
    { key: 'ms', label: 'Listening time', time: true },
    { key: 'plays', label: 'Plays' },
    { key: 'items', label: 'Artists' },
    { key: 'tracks', label: 'Different tracks' },
    { key: 'activeDays', label: 'Days listened' },
  ],
  youtube: [
    { key: 'ms', label: 'Watch time (estimate)', time: true },
    { key: 'videos', label: 'Videos watched' },
    { key: 'items', label: 'Channels' },
  ],
}

const NAMES: Record<Platform, { item: string; items: string; name: string }> = {
  spotify: { item: 'artist', items: 'Artists', name: 'Spotify' },
  youtube: { item: 'channel', items: 'Channels', name: 'YouTube' },
}

export default function ComparePage() {
  const datasets = useDatasets()
  const has = (p: Platform) => datasets.some((d) => d.platform === p)
  const [platform, setPlatform] = useState<Platform>(
    has('spotify') || !has('youtube') ? 'spotify' : 'youtube',
  )
  const sides = useMemo(
    () =>
      datasets
        .filter((d) => d.platform === platform)
        .sort((a, b) => a.importedAt - b.importedAt)
        .flatMap(sidesOf),
    [datasets, platform],
  )
  const pairKey = sides.map((s) => s.id).join('|')

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <CompareIcon size={20} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold sm:text-[28px]">Compare</h1>
            <p className="text-[13px] text-muted">
              Two exports side by side: yours and a friend’s, or this year and last.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label="Platform"
            value={platform}
            onChange={setPlatform}
            options={[
              { value: 'spotify', label: 'Spotify' },
              { value: 'youtube', label: 'YouTube' },
            ]}
          />
          {sides.length >= 2 && <AddExport />}
        </div>
      </div>
      {sides.length < 2 ? (
        <NeedData platform={platform} />
      ) : (
        <Comparison key={`${platform}:${pairKey}`} platform={platform} sides={sides} />
      )}
    </Page>
  )
}

function FileInput({ input }: { input: RefObject<HTMLInputElement | null> }) {
  return (
    <input
      ref={input}
      type="file"
      multiple
      accept={ACCEPT}
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      data-testid="compare-file-input"
      onChange={(e) => {
        const files = [...(e.target.files ?? [])]
        e.target.value = ''
        void importFiles(files, { go: false })
      }}
    />
  )
}

/** Adds another export (a friend's, or a newer one of your own) without leaving the page. */
function AddExport() {
  const input = useRef<HTMLInputElement>(null)
  const busy = useImport().status === 'working'
  return (
    <>
      <FileInput input={input} />
      <Button size="sm" onClick={() => input.current?.click()} disabled={busy}>
        <UploadIcon size={15} /> Add an export
      </Button>
    </>
  )
}

function NeedData({ platform }: { platform: Platform }) {
  const input = useRef<HTMLInputElement>(null)
  const busy = useImport().status === 'working'
  return (
    <EmptyState
      icon={<CompareIcon size={20} />}
      title={`Add ${NAMES[platform].name} exports to compare`}
      actions={
        <>
          <FileInput input={input} />
          <Button variant="primary" onClick={() => input.current?.click()} disabled={busy}>
            <UploadIcon size={16} /> Open exports
          </Button>
          <Button
            onClick={() => loadSample(platform, { go: false })}
            disabled={busy}
            data-testid={`compare-sample-${platform}`}
          >
            Try with sample data
          </Button>
        </>
      }
    >
      <p>
        Drop your export and a friend’s to see how much your taste overlaps, what you both love and
        what only one of you plays. One export is enough to compare two of its years. Both stay in
        this browser.
      </p>
    </EmptyState>
  )
}

function Comparison({ platform, sides }: { platform: Platform; sides: CompareSide[] }) {
  const [first, second] = defaultPair(sides)!
  const [aId, setA] = useState(first)
  const [bId, setB] = useState(second)
  const [kind, setKind] = useState<'items' | 'tracks'>('items')
  const a = sides.find((s) => s.id === aId) ?? sides[0]!
  const b = sides.find((s) => s.id === bId) ?? sides[1]!
  const names = NAMES[platform]
  const showTracks = platform === 'spotify' && kind === 'tracks'
  const listA = (showTracks ? a.tracks : a.items) ?? []
  const listB = (showTracks ? b.tracks : b.items) ?? []
  const score = matchScore(a.items, b.items)
  const diff = useMemo(() => diffLists(listA, listB), [listA, listB])
  const artistDiff = useMemo(() => diffLists(a.items, b.items), [a.items, b.items])
  const sample = a.sample || b.sample
  const options = sides.map((s) => ({
    value: s.id,
    label: `${s.year === null ? 'All of ' : ''}${s.label}${s.sample ? ' (sample)' : ''}`,
  }))
  const same = a.id === b.id

  const card = useMemo<CardSpec>(() => {
    const maxA = Math.max(1, ...a.items.map((i) => i.value))
    const maxB = Math.max(1, ...b.items.map((i) => i.value))
    return {
      platform: names.name,
      eyebrow: `${a.range} vs ${b.range}`,
      big: formatPercent(score),
      bigLabel: 'taste match',
      stats: [
        {
          label: `Shared ${names.items.toLowerCase()}`,
          value: formatNumber(artistDiff.shared.length),
        },
        { label: 'Only first', value: formatNumber(artistDiff.onlyA.length) },
        { label: 'Only second', value: formatNumber(artistDiff.onlyB.length) },
      ],
      list: {
        title: 'You both love',
        items: artistDiff.shared.slice(0, 5).map((s) => ({
          name: s.name,
          value: `#${s.rankA} · #${s.rankB}`,
          share: (s.valueA / maxA + s.valueB / maxB) / 2,
        })),
      },
      sample,
    }
  }, [a, b, score, artistDiff, names, sample])

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
        <SidePicker
          tone="accent"
          title="First"
          side={a}
          value={a.id}
          onChange={setA}
          options={options}
        />
        <Button
          variant="ghost"
          size="sm"
          className="self-center"
          onClick={() => {
            setA(b.id)
            setB(a.id)
          }}
          aria-label="Swap first and second"
        >
          <span aria-hidden="true">⇄</span>
        </Button>
        <SidePicker
          tone="warm"
          title="Second"
          side={b}
          value={b.id}
          onChange={setB}
          options={options}
        />
      </div>

      {same ? (
        <EmptyState title="Pick two different things to compare" className="py-8">
          Both sides are the same. Choose another export or another year on one side.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel
              title="Taste match"
              description={`How much the top ${names.items.toLowerCase()} overlap, by time`}
              actions={<ShareButton spec={card} fileName={`unpacked-compare-${platform}.png`} />}
            >
              <div className="flex flex-col gap-1">
                <span
                  data-testid="match-score"
                  className="tabular font-display text-[44px] font-semibold leading-none tracking-tight text-accent"
                >
                  {formatPercent(score)}
                </span>
                <span className="text-sm font-medium">{matchWord(score)}</span>
                <span className="text-[13px] text-muted">
                  {formatNumber(artistDiff.shared.length)} {names.item}
                  {artistDiff.shared.length === 1 ? '' : 's'} in both top lists
                </span>
              </div>
            </Panel>
            <Panel title="Side by side" className="lg:col-span-2">
              <StatTable platform={platform} a={a} b={b} />
            </Panel>
          </div>

          {platform === 'spotify' && (
            <Segmented
              label="List"
              value={kind}
              onChange={setKind}
              className="self-start"
              options={[
                { value: 'items', label: 'Artists' },
                { value: 'tracks', label: 'Tracks' },
              ]}
            />
          )}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel
              title="In both"
              description={`${formatNumber(diff.shared.length)} shared · rank on each side`}
            >
              <ItemList
                label="In both"
                empty="Nothing shared in the top lists."
                items={diff.shared.map((s) => ({
                  key: s.key,
                  name: s.name,
                  sub: s.sub,
                  right: (
                    <span className="tabular font-mono text-[12px]">
                      <span className="text-accent">#{s.rankA}</span>
                      <span className="text-faint"> · </span>
                      <span className="text-warm">#{s.rankB}</span>
                    </span>
                  ),
                }))}
              />
            </Panel>
            <OnlyPanel title="Only in first" side={a} items={diff.onlyA} tone="accent" />
            <OnlyPanel title="Only in second" side={b} items={diff.onlyB} tone="warm" />
          </div>
          <Footnote>
            Lists come from each side’s top {names.items.toLowerCase()}
            {platform === 'spotify' ? ' and tracks' : ''}, so “only in first” means it isn’t in the
            second side’s top list, not that it was never played. The match is the share of time
            both sides give to the same {names.item}s: 100 % would be identical top lists.
            {platform === 'youtube' && ' YouTube watch time is an estimate.'}
          </Footnote>
        </>
      )}
    </>
  )
}

function SidePicker({
  tone,
  title,
  side,
  value,
  onChange,
  options,
}: {
  tone: 'accent' | 'warm'
  title: string
  side: CompareSide
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-xl border bg-surface p-3 shadow-card',
        tone === 'accent' ? 'border-accent/40' : 'border-warm/40',
      )}
    >
      <span className={cn('eyebrow', tone === 'accent' ? 'text-accent' : 'text-warm')}>
        {title}
      </span>
      <Select label={`${title} side`} value={value} onChange={onChange} options={options} />
      <span className="truncate text-[12.5px] text-muted">{side.range}</span>
    </div>
  )
}

const signed = (c: number) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${formatPercent(Math.abs(c))}`

function StatTable({ platform, a, b }: { platform: Platform; a: CompareSide; b: CompareSide }) {
  const rows = STATS[platform]
    .map((r) => ({ ...r, va: a.stats[r.key], vb: b.stats[r.key] }))
    .filter((r) => r.va !== undefined || r.vb !== undefined)
  const peak = (h?: number[]) => (h ? h.indexOf(Math.max(...h)) : undefined)
  const pa = peak(a.hours)
  const pb = peak(b.hours)
  const fmt = (v: number | undefined, time?: boolean) =>
    v === undefined ? '–' : time ? formatDuration(v) : formatNumber(v)
  const gap = pa !== undefined && pb !== undefined ? Math.abs(pa - pb) : 0
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[12px] text-muted">
            <th className="py-1.5 pr-3 font-medium">
              <span className="sr-only">Measure</span>
            </th>
            <th className="py-1.5 pr-3 text-right font-medium text-accent">First</th>
            <th className="py-1.5 pr-3 text-right font-medium text-warm">Second</th>
            <th className="py-1.5 text-right font-medium">Difference</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {rows.map((r) => {
            const c = change(r.va, r.vb)
            return (
              <tr key={r.key} className="border-t border-line">
                <th scope="row" className="py-2 pr-3 text-left font-normal text-muted">
                  {r.label}
                </th>
                <td className="py-2 pr-3 text-right font-medium">{fmt(r.va, r.time)}</td>
                <td className="py-2 pr-3 text-right font-medium">{fmt(r.vb, r.time)}</td>
                <td className="py-2 text-right text-muted">{c === null ? '–' : signed(c)}</td>
              </tr>
            )
          })}
          {pa !== undefined && pb !== undefined && (
            <tr className="border-t border-line">
              <th scope="row" className="py-2 pr-3 text-left font-normal text-muted">
                Busiest hour
              </th>
              <td className="py-2 pr-3 text-right font-medium">{formatHour(pa)}</td>
              <td className="py-2 pr-3 text-right font-medium">{formatHour(pb)}</td>
              <td className="py-2 text-right text-muted">
                {gap === 0 ? 'Same' : `${Math.min(gap, 24 - gap)} h apart`}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function OnlyPanel({
  title,
  side,
  items,
  tone,
}: {
  title: string
  side: CompareSide
  items: (CompareItem & { rank: number })[]
  tone: 'accent' | 'warm'
}) {
  return (
    <Panel title={title} description={`${formatNumber(items.length)} · ${side.range}`}>
      <ItemList
        label={title}
        empty="Everything here is in the other side too."
        items={items.map((i) => ({
          key: i.key,
          name: i.name,
          sub: i.sub,
          right: (
            <span
              className={cn(
                'tabular font-mono text-[12px]',
                tone === 'accent' ? 'text-accent' : 'text-warm',
              )}
            >
              #{i.rank}
            </span>
          ),
        }))}
      />
    </Panel>
  )
}

function ItemList({
  label,
  items,
  empty,
}: {
  label: string
  items: { key: string; name: string; sub?: string; right: ReactNode }[]
  empty: string
}) {
  const [all, setAll] = useState(false)
  if (!items.length) return <p className="text-[13px] text-muted">{empty}</p>
  const shown = all ? items : items.slice(0, 10)
  return (
    <div className="flex flex-col gap-2">
      <ol aria-label={label} className="flex flex-col">
        {shown.map((i) => (
          <li
            key={i.key}
            className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-b-0"
          >
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{i.name}</div>
              {i.sub && <div className="truncate text-[12.5px] text-muted">{i.sub}</div>}
            </div>
            {i.right}
          </li>
        ))}
      </ol>
      {items.length > 10 && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show all ${items.length}`}
        </Button>
      )}
    </div>
  )
}
