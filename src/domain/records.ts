import type { Field, Item } from '../core/types'
import { itemsFromSheets, laneASignedSheets } from './bowling'

export const fields: Field[] = [
  {
    "key": "frame",
    "label": "格号",
    "type": "number",
    "unit": "格",
    "min": 1,
    "max": 10,
    "step": 1
  },
  {
    "key": "rolls",
    "label": "击瓶数（逗号分隔）",
    "type": "text"
  }
]

const notes: Record<number, string> = {
  1: '开局全中',
  2: '补中',
  3: '第二球落沟',
  4: '连中起点',
  5: '连中第二格',
  6: '连中第三格',
  7: '五瓶未倒（记分员核实应为 0,0）',
  8: '补中追分',
  9: '末格前补中',
  10: '加球扫清余瓶（记分员核实应为 8,1）',
}

/** 甲道样例逐格记录，沿用 202-* 标识；内容即原签发球卡（177 分）。 */
export const seedRecords: Item[] = itemsFromSheets('202', '甲道样例', laneASignedSheets).map(item => ({
  ...item,
  id: item.id.replace('202-f', '202-'),
  note: notes[Number(item.values.frame)] ?? '',
}))
