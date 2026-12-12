import type { FrameSheet, Item } from '../core/types'

/**
 * 十瓶保龄球整局计分（纯函数）。
 * 前九格：全中奖励后两球、补中奖励后一球；末格加球直接计入本格。
 * 返回逐格累计分（待结格不在累计中推进）与总分。
 */
export function scoreGame(sheets: FrameSheet[]): { cumulative: number[]; total: number } {
  const ordered = [...sheets].sort((a, b) => a.frame - b.frame)
  const flat = ordered.flatMap(frame => frame.rolls)
  const cumulative: number[] = []
  let total = 0
  let idx = 0
  for (const frame of ordered) {
    const rolls = frame.rolls
    if (frame.frame === 10) {
      total += rolls.reduce((sum, n) => sum + n, 0)
      cumulative.push(total)
      break
    }
    const first = flat[idx]
    if (first === undefined) break
    if (first === 10) {
      total += flat[idx] + (flat[idx + 1] ?? 0) + (flat[idx + 2] ?? 0)
      idx += 1
    } else {
      const second = flat[idx + 1] ?? 0
      const spare = first + second === 10
      total += first + second + (spare ? (flat[idx + 2] ?? 0) : 0)
      idx += 2
    }
    cumulative.push(total)
  }
  return { cumulative, total }
}

/** 把逐格投球记录（Item，rolls 为逗号分隔文本）转换成 FrameSheet 列表。 */
export function sheetsFromItems(items: Item[]): FrameSheet[] {
  return [...items]
    .map(item => ({ frame: Number(item.values.frame), rolls: String(item.values.rolls).split(/[,，]/).map(Number) }))
    .filter(frame => Number.isInteger(frame.frame) && frame.rolls.every(n => Number.isFinite(n)))
    .sort((a, b) => a.frame - b.frame)
}

/** 从整局球卡生成与 domain/records 一致的逐格 Item 列表。 */
export function itemsFromSheets(gameId: string, group: string, sheets: FrameSheet[]): Item[] {
  return sheets.map(frame => ({
    id: `${gameId}-f${frame.frame}`,
    name: `第 ${frame.frame} 格`,
    group,
    note: '',
    values: { frame: frame.frame, rolls: frame.rolls.join(',') },
  }))
}

/** 甲道样例的原签发球卡（177 分），含两处抄错：第 7 格 2,3 与第 10 格 10,8,2。 */
export const laneASignedSheets: FrameSheet[] = [
  { frame: 1, rolls: [10] },
  { frame: 2, rolls: [7, 3] },
  { frame: 3, rolls: [9, 0] },
  { frame: 4, rolls: [10] },
  { frame: 5, rolls: [10] },
  { frame: 6, rolls: [10] },
  { frame: 7, rolls: [2, 3] },
  { frame: 8, rolls: [6, 4] },
  { frame: 9, rolls: [7, 3] },
  { frame: 10, rolls: [10, 8, 2] },
]

/** 甲道记分员核实后的更正球卡（152 分）：第 7 格应为 0,0，第 10 格应为 8,1。 */
export const laneACorrectedSheets: FrameSheet[] = [
  { frame: 1, rolls: [10] },
  { frame: 2, rolls: [7, 3] },
  { frame: 3, rolls: [9, 0] },
  { frame: 4, rolls: [10] },
  { frame: 5, rolls: [10] },
  { frame: 6, rolls: [10] },
  { frame: 7, rolls: [0, 0] },
  { frame: 8, rolls: [6, 4] },
  { frame: 9, rolls: [7, 3] },
  { frame: 10, rolls: [8, 1] },
]

/** 乙道无争议球卡（170 分）。 */
export const laneBSheets: FrameSheet[] = [
  { frame: 1, rolls: [10] },
  { frame: 2, rolls: [10] },
  { frame: 3, rolls: [5, 2] },
  { frame: 4, rolls: [10] },
  { frame: 5, rolls: [10] },
  { frame: 6, rolls: [8, 0] },
  { frame: 7, rolls: [6, 3] },
  { frame: 8, rolls: [10] },
  { frame: 9, rolls: [10] },
  { frame: 10, rolls: [1, 9, 7] },
]

export const laneAId = 'lane-a-sample'
export const laneAName = '甲道'
export const laneBName = '乙道'
