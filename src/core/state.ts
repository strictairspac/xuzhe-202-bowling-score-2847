import { fields } from '../domain/records'
import { controls } from '../domain/controls'
import {
  deleteItem,
  hasHandoff,
  readItem,
  readState,
  resetStorage,
  watchStorage,
  writeHandoff,
  writeItem,
  writeRole,
  writeRun,
} from './storage'
import { evaluate } from '../domain/analysis'
import { buildWarmupAdvice } from '../domain/warmup'
import { validateFields } from './validation'
import { laneACorrectedSheets, laneAId, scoreGame } from '../domain/bowling'
import type { Item, Parameters, Role, Snapshot, State, WarmupAdvice } from './types'

export function createWorkspace() {
  // 启动时全量装载一次（首次会同步种子数据）；之后靠逐实体写入与 storage 事件维护。
  let current: State = readState()
  const observers = new Set<() => void>()

  function refresh() {
    current = readState()
    for (const notify of observers) notify()
  }

  // 其他标签页的每一次保存都落在独立键上，这里拿到局部补丁后的视图即可，不会覆盖任何一格。
  watchStorage((_change, next) => {
    current = next
    for (const notify of observers) notify()
  })

  function publish(next: State, error = '') {
    if (!error) {
      current = next
      for (const notify of observers) notify()
    }
    return error
  }

  return {
    state: () => current,
    subscribe(refreshView: () => void) {
      observers.add(refreshView)
      return () => { observers.delete(refreshView) }
    },
    role(role: Role) {
      writeRole(role)
      return publish({ ...current, role })
    },
    save(source: Item) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      const item = { ...source, name: source.name.trim(), group: source.group.trim(), values: { ...source.values } }
      if (!item.name || !item.group) return '请填写记录名称和分组。'
      const error = validateFields(fields, item.values)
      if (error) return error
      if (!item.id) item.id = crypto.randomUUID()
      const failed = writeItem(item)
      if (failed) return failed
      const exists = current.items.some(existing => existing.id === item.id)
      const items = exists
        ? current.items.map(existing => (existing.id === item.id ? item : existing))
        : [...current.items, item]
      return publish({ ...current, items: items.sort((a, b) => Number(a.values.frame) - Number(b.values.frame)) })
    },
    remove(id: string) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      deleteItem(id)
      return publish({ ...current, items: current.items.filter(item => item.id !== id) })
    },
    /**
     * 奖励回放：保存演算前从存储逐键重读当前逐格记录。
     * 即使本标签页打开后另一标签页改过别的格，回放也基于最新数据，
     * 不会把过期的整局内存状态整体写回（旧实现因此报“浏览器无法保存本次更改”）。
     */
    run(parameters: Parameters, scenario: string, selected: string[]) {
      if (current.role === 'reader') return '访客仅可查看已有结论。'
      const items = selected
        .map(id => readItem(id))
        .filter((item): item is Item => Boolean(item))
      if (!items.length) return '请至少选择一条记录。'
      const error = validateFields(controls, parameters)
      if (error) return error
      try {
        const run: Snapshot = {
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          scenario,
          parameters: { ...parameters },
          records: structuredClone(items),
          inputs: items.map(item => item.name + ' · ' + item.id),
          result: evaluate(items, parameters),
          kind: 'corrected',
          gameId: laneAId,
          basedOn: current.runs.find(r => r.kind === 'signed')?.id,
        }
        const failed = writeRun(run)
        if (failed) return failed
        return publish({ ...current, runs: [run, ...current.runs] })
      } catch {
        return '演算未完成，请检查当前输入和参数。'
      }
    },
    sign(runId: string, note: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后签发。'
      if (!note.trim()) return '请填写交接说明。'
      if (!current.runs.some(run => run.id === runId)) return '这份演算记录已经不存在。'
      if (hasHandoff(runId)) return '这份记录已签发。'
      const handoff = { runId, at: new Date().toISOString(), note: note.trim() }
      writeHandoff(handoff)
      return publish({ ...current, handoffs: [handoff, ...current.handoffs] })
    },
    /** 热身点名建议：新卡未签时明确点名，并写明成绩依据与另一人错过热身的风险。 */
    warmupAdvice(): WarmupAdvice {
      const correctedRun = current.runs.find(run => run.kind === 'corrected')
      const correctionSigned = correctedRun ? hasHandoff(correctedRun.id) : false
      return buildWarmupAdvice(correctionSigned)
    },
    /** 更正后整局应结清的分数。 */
    correctedTotal(): number {
      return scoreGame(laneACorrectedSheets).total
    },
    /** 测试/演示重置：清空本站存储并重新装载种子。 */
    resetForDemo() {
      resetStorage()
      refresh()
    },
  }
}

export const workspace = createWorkspace()

// 测试钩子：仅在显式开启时挂到 window，供 Playwright 重置与断言。
declare global {
  interface Window { __bowlingDebug?: unknown }
}
if (typeof window !== 'undefined' && ['1', 'true'].includes(localStorage.getItem('xuzhe:debug') ?? '')) {
  window.__bowlingDebug = {
    reset: () => workspace.resetForDemo(),
    state: () => workspace.state(),
    correctedTotal: () => workspace.correctedTotal(),
  }
}
