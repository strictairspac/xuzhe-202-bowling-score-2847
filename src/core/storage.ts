import { meta } from './workspace'
import { buildHistoryRuns, HISTORY_RUN_COUNT } from '../domain/history'
import { seedRecords } from '../domain/records'
import type { Handoff, Item, Role, Snapshot, State } from './types'

/**
 * 存储设计：不再把整个工作区压成一个 JSON 大对象（那会让两个标签页
 * 各自读旧值→改一格→整体写回，后写者覆盖先写者的另一格更正）。
 *
 * 每条记录 / 每次演算 / 每份签发各占一个 localStorage 键：
 *  - 两位录入员同时更正不同格时写入的是不同键，互不覆盖；
 *  - 存储事件让所有已打开的标签页增量同步，旧奖励回放页也不会再拿着
 *    过期内存状态去整体写回（此前的“浏览器无法保存本次更改”即源于此）。
 *
 * 内存缓存保证热路径（回放点击）无需扫描约 1800 个存储键，满足 300ms 上限；
 * 本标签页的写入即时维护缓存，其他标签页的写入由 storage 事件触发局部更新。
 */
const prefix = meta.slug + ':workspace:v2:'
const metaKey = prefix + 'meta'
const itemKey = (id: string) => prefix + 'item:' + id
const runKey = (id: string) => prefix + 'run:' + id
const handoffKey = (runId: string) => prefix + 'handoff:' + runId
const roleKey = prefix + 'role'

const roles: Role[] = ['operator', 'reviewer', 'reader']

type Cache = {
  items: Map<string, Item>
  runs: Map<string, Snapshot>
  handoffs: Map<string, Handoff>
  role: Role
  loaded: boolean
}

const cache: Cache = {
  items: new Map(),
  runs: new Map(),
  handoffs: new Map(),
  role: 'operator',
  loaded: false,
}

function readJSON<T>(key: string): T | undefined {
  const raw = localStorage.getItem(key)
  if (raw === null) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

function listKeys(kind: 'item' | 'run' | 'handoff'): string[] {
  const head = prefix + kind + ':'
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && key.startsWith(head)) keys.push(key)
  }
  return keys
}

/** 首次打开：装载逐格样例与 1793 次甲道整局复核（最后一次已签发）。 */
function seedIfEmpty() {
  if (localStorage.getItem(metaKey) !== null) return
  for (const item of seedRecords) localStorage.setItem(itemKey(item.id), JSON.stringify(item))
  const runs = buildHistoryRuns()
  for (const run of runs) localStorage.setItem(runKey(run.id), JSON.stringify(run))
  const signed = runs.find(run => run.kind === 'signed')
  if (signed) {
    const handoff: Handoff = { runId: signed.id, at: signed.at, note: '甲道样例整局复核 177 分，复核员签发。' }
    localStorage.setItem(handoffKey(handoff.runId), JSON.stringify(handoff))
  }
  localStorage.setItem(roleKey, JSON.stringify('operator'))
  localStorage.setItem(metaKey, JSON.stringify({ version: 2, seededAt: Date.now(), historyRuns: HISTORY_RUN_COUNT }))
}

function loadAll() {
  cache.items.clear()
  cache.runs.clear()
  cache.handoffs.clear()
  for (const key of listKeys('item')) {
    const value = readJSON<Item>(key)
    if (value) cache.items.set(value.id, value)
  }
  for (const key of listKeys('run')) {
    const value = readJSON<Snapshot>(key)
    if (value) cache.runs.set(value.id, value)
  }
  for (const key of listKeys('handoff')) {
    const value = readJSON<Handoff>(key)
    if (value) cache.handoffs.set(value.runId, value)
  }
  cache.role = roles.includes(readJSON<Role>(roleKey) as Role) ? (readJSON<Role>(roleKey) as Role) : 'operator'
  cache.loaded = true
}

/** 读入完整工作区（首次全量扫描；之后直接由缓存组装，O(n) 仅做排序）。 */
export function readState(): State {
  seedIfEmpty()
  if (!cache.loaded) loadAll()
  return snapshot()
}

function snapshot(): State {
  const items = [...cache.items.values()].sort((a, b) => Number(a.values.frame) - Number(b.values.frame))
  const runs = [...cache.runs.values()].sort((a, b) => (a.at < b.at ? 1 : -1))
  const handoffs = [...cache.handoffs.values()].sort((a, b) => (a.at < b.at ? 1 : -1))
  return { items, runs, handoffs, role: cache.role }
}

/** 跨标签页 storage 事件对应的局部缓存更新，避免全量重扫。 */
function patchFromStorage(key: string): State {
  if (key === roleKey) {
    cache.role = readJSON<Role>(roleKey) ?? 'operator'
  } else if (key.startsWith(prefix + 'item:')) {
    const id = key.slice(itemKey('').length)
    const value = readJSON<Item>(key)
    if (value) cache.items.set(id, value)
    else cache.items.delete(id)
  } else if (key.startsWith(prefix + 'run:')) {
    const id = key.slice(runKey('').length)
    const value = readJSON<Snapshot>(key)
    if (value) cache.runs.set(id, value)
    else cache.runs.delete(id)
  } else if (key.startsWith(prefix + 'handoff:')) {
    const id = key.slice(handoffKey('').length)
    const value = readJSON<Handoff>(key)
    if (value) cache.handoffs.set(id, value)
    else cache.handoffs.delete(id)
  }
  return snapshot()
}

export function readItem(id: string): Item | undefined {
  if (cache.loaded) return cache.items.get(id)
  return readJSON<Item>(itemKey(id))
}

export function writeItem(item: Item): string {
  try {
    localStorage.setItem(itemKey(item.id), JSON.stringify(item))
    cache.items.set(item.id, item)
    return ''
  } catch {
    return '浏览器无法保存本次更改，请释放存储空间后重试，或先导出交接凭证。'
  }
}

export function deleteItem(id: string) {
  localStorage.removeItem(itemKey(id))
  cache.items.delete(id)
}

export function writeRun(run: Snapshot): string {
  try {
    localStorage.setItem(runKey(run.id), JSON.stringify(run))
    cache.runs.set(run.id, run)
    return ''
  } catch {
    return '浏览器无法保存本次更改，请释放存储空间后重试，或先导出交接凭证。'
  }
}

export function writeRole(role: Role) {
  localStorage.setItem(roleKey, JSON.stringify(role))
  cache.role = role
}

export function writeHandoff(handoff: Handoff) {
  localStorage.setItem(handoffKey(handoff.runId), JSON.stringify(handoff))
  cache.handoffs.set(handoff.runId, handoff)
}

export function hasHandoff(runId: string): boolean {
  if (cache.loaded) return cache.handoffs.has(runId)
  return localStorage.getItem(handoffKey(runId)) !== null
}

/** 清空本站工作区（供端到端测试与演示重置使用）。 */
export function resetStorage() {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && key.startsWith(prefix)) keys.push(key)
  }
  for (const key of keys) localStorage.removeItem(key)
  cache.items.clear()
  cache.runs.clear()
  cache.handoffs.clear()
  cache.loaded = false
  seedIfEmpty()
  loadAll()
}

type StorageChange = { kind: 'item' | 'run' | 'handoff' | 'role' | 'reset' }

/**
 * 跨标签页增量同步：storage 事件只在其他标签页提交时触发，
 * 本标签页的写入不会回环，避免重复刷新；回调拿到的是局部补丁后的最新视图。
 */
export function watchStorage(onChange: (change: StorageChange, next: State) => void): () => void {
  const handler = (event: StorageEvent) => {
    if (!event.key || !event.key.startsWith(prefix)) return
    if (event.key === metaKey && event.newValue === null) {
      cache.loaded = false
      loadAll()
      onChange({ kind: 'reset' }, snapshot())
      return
    }
    if (!cache.loaded) loadAll()
    const kind = event.key === roleKey
      ? 'role'
      : event.key.startsWith(prefix + 'item:')
        ? 'item'
        : event.key.startsWith(prefix + 'run:')
          ? 'run'
          : 'handoff'
    onChange({ kind }, patchFromStorage(event.key))
  }
  window.addEventListener('storage', handler)
  return () => window.removeEventListener('storage', handler)
}
