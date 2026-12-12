import { evaluate } from './analysis'
import { itemsFromSheets, laneAId, laneAName, laneASignedSheets } from './bowling'
import type { FrameSheet, Result, Snapshot } from '../core/types'

/** 历史演算总次数：1793 次甲道样例整局复核，最后一次已签发。 */
export const HISTORY_RUN_COUNT = 1793
const BASE_TIME = Date.parse('2026-12-12T10:00:00+08:00')
const STEP_MS = 3 * 60 * 1000

/** 确定性 PRNG，保证每次装载的历史演算完全一致。 */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 生成一张合法的整局球卡（前九格 + 末格加球）。 */
export function randomSheet(rnd: () => number): FrameSheet[] {
  const sheets: FrameSheet[] = []
  for (let frame = 1; frame <= 9; frame++) {
    if (rnd() < 0.25) {
      sheets.push({ frame, rolls: [10] })
      continue
    }
    const first = Math.floor(rnd() * 10)
    const second = Math.floor(rnd() * (10 - first))
    sheets.push({ frame, rolls: [first, second] })
  }
  const first = Math.floor(rnd() * 11)
  if (first === 10) {
    const second = Math.floor(rnd() * 11)
    const third = second === 10 ? Math.floor(rnd() * 11) : Math.floor(rnd() * (10 - second))
    sheets.push({ frame: 10, rolls: [first, second, third] })
  } else {
    const second = Math.floor(rnd() * (11 - first))
    if (first + second === 10) {
      sheets.push({ frame: 10, rolls: [first, second, Math.floor(rnd() * 11)] })
    } else {
      sheets.push({ frame: 10, rolls: [first, second] })
    }
  }
  return sheets
}

function compactResult(headline: string, total: number, at: string): Result {
  return {
    headline,
    summary: '历史整局复核快照：按连续有效记录计分，逐格奖励已到账。',
    metrics: [
      { label: '已结格', value: '10/10', detail: '奖励已全部到账' },
      { label: '待结格', value: '0', detail: '已录入，仍需后续投球' },
      { label: '距目标', value: `${Math.max(0, 170 - total)} 分`, detail: '本局目标 170 分' },
    ],
    findings: [{ id: 'frame-10', title: '整局结清', detail: `历史复核于 ${at} 完成，结清 ${total} 分。`, value: `${total} 分`, tone: 'good' }],
    plot: { title: '已结累计分', unit: '分', variant: 'line', marks: [{ label: '第 10 格', value: total }] },
  }
}

/**
 * 构建 1793 次甲道整局复核：前 1792 次为随机历史演算，
 * 第 1793 次为最近一次、已签发的 177 分原签发凭证（内容与逐格投球页一致）。
 */
export function buildHistoryRuns(): Snapshot[] {
  const rnd = mulberry32(20261212)
  const runs: Snapshot[] = []
  for (let i = 0; i < HISTORY_RUN_COUNT - 1; i++) {
    const sheets = randomSheet(rnd)
    const items = itemsFromSheets(`${laneAId}-h${i + 1}`, laneAName, sheets)
    const result = evaluate(items, { until: 10, target: 170 })
    const score = Number(result.headline.match(/已结 (\d+) 分/)?.[1] ?? 0)
    const at = new Date(BASE_TIME + i * STEP_MS).toISOString()
    runs.push({
      id: `history-${i + 1}`,
      at,
      scenario: '整局复核',
      parameters: { until: 10, target: 170 },
      inputs: items.map(item => `${item.name} · ${item.id}`),
      records: items,
      result: compactResult(result.headline, score, at),
      kind: 'history',
      gameId: laneAId,
    })
  }
  // 第 1793 次：最近一次且已签发的原凭证，保留完整 evaluate 结论与原始投球。
  const signedItems = itemsFromSheets(laneAId, laneAName, laneASignedSheets)
  const signedAt = new Date(BASE_TIME + (HISTORY_RUN_COUNT - 1) * STEP_MS).toISOString()
  runs.push({
    id: 'signed-lane-a-177',
    at: signedAt,
    scenario: '整局复核',
    parameters: { until: 10, target: 170 },
    inputs: signedItems.map(item => `${item.name} · ${item.id}`),
    records: signedItems,
    result: evaluate(signedItems, { until: 10, target: 170 }),
    kind: 'signed',
    gameId: laneAId,
  })
  return runs
}
