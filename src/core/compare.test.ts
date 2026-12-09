import { describe, expect, it } from 'vitest'
import { type CompareItem, change, defaultPair, diffLists, matchScore, matchWord } from './compare'

const list = (...pairs: [string, number][]): CompareItem[] =>
  pairs.map(([name, value]) => ({ key: name.toLowerCase(), name, value }))

describe('matchScore', () => {
  it('is 1 for identical lists and 0 for nothing shared', () => {
    const a = list(['A', 3], ['B', 1])
    expect(matchScore(a, a)).toBeCloseTo(1)
    expect(matchScore(a, list(['C', 5]))).toBe(0)
  })

  it('takes the smaller share of each shared item', () => {
    // A: x 75 %, y 25 %. B: x 50 %, z 50 %. Shared x → min(0.75, 0.5) = 0.5
    expect(matchScore(list(['x', 3], ['y', 1]), list(['x', 1], ['z', 1]))).toBeCloseTo(0.5)
  })

  it('handles empty and zero lists', () => {
    expect(matchScore([], list(['x', 1]))).toBe(0)
    expect(matchScore(list(['x', 0]), list(['x', 1]))).toBe(0)
  })
})

describe('diffLists', () => {
  it('splits shared and one-sided items with ranks', () => {
    const d = diffLists(list(['A', 9], ['B', 5], ['C', 1]), list(['C', 9], ['D', 4], ['A', 2]))
    expect(d.shared.map((s) => [s.name, s.rankA, s.rankB])).toEqual([
      ['A', 1, 3],
      ['C', 3, 1],
    ])
    expect(d.onlyA.map((x) => x.name)).toEqual(['B'])
    expect(d.onlyB.map((x) => x.name)).toEqual(['D'])
  })

  it('matches names without caring about case', () => {
    const d = diffLists(
      [{ key: 'night ferry', name: 'Night Ferry', value: 1 }],
      [{ key: 'night ferry', name: 'NIGHT FERRY', value: 1 }],
    )
    expect(d.shared).toHaveLength(1)
  })
})

describe('change', () => {
  it('returns relative change or null', () => {
    expect(change(100, 150)).toBeCloseTo(0.5)
    expect(change(0, 10)).toBeNull()
    expect(change(undefined, 10)).toBeNull()
  })
})

describe('matchWord', () => {
  it('names the score', () => {
    expect(matchWord(0.7)).toBe('Almost the same taste')
    expect(matchWord(0)).toBe('Nothing in common')
  })
})

describe('defaultPair', () => {
  const side = (id: string, year: number | null) => ({
    id,
    datasetId: 'd',
    label: id,
    range: '',
    year,
    stats: {},
    items: [],
    sample: false,
  })

  it('prefers two whole exports', () => {
    expect(defaultPair([side('a', null), side('a1', 2025), side('b', null)])).toEqual(['a', 'b'])
  })

  it('falls back to the last two years of one export', () => {
    expect(defaultPair([side('a', null), side('a26', 2026), side('a25', 2025)])).toEqual([
      'a25',
      'a26',
    ])
  })

  it('needs two sides', () => {
    expect(defaultPair([side('a', null)])).toBeNull()
  })
})
