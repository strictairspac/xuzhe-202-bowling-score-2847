export type InputValue = string | number
export type Field = { key: string; label: string; type: 'number' | 'text' | 'select'; unit?: string; min?: number; max?: number; step?: number; options?: string[] }
export type Item = { id: string; name: string; group: string; values: Record<string, InputValue>; note: string }
export type Scenario = { name: string; description: string; values: Record<string, InputValue> }
export type Tone = 'good' | 'warn' | 'neutral'
export type Finding = { id: string; title: string; detail: string; value: string; tone: Tone }
export type Metric = { label: string; value: string; detail: string }
export type Mark = { label: string; value: number; limit?: number; group?: string }
export type PlotBlock = { x: number; y: number; width: number; height: number; label?: string; tone?: Tone }
export type PlotPath = { points: [number, number][]; tone?: Tone; color?: string; filled?: boolean }
export type PlotLayout = { width: number; height: number; blocks?: PlotBlock[]; paths?: PlotPath[] }
export type Plot = { title: string; unit: string; marks: Mark[]; variant: 'bars' | 'line' | 'range' | 'matrix' | 'stack'; layout?: PlotLayout }
export type Result = { headline: string; summary: string; metrics: Metric[]; findings: Finding[]; plot: Plot }
export type Parameters = Record<string, InputValue>

export type Role = 'operator' | 'reviewer' | 'reader'

/** 演算类别：历史整局复核、原签发凭证、更正后整局回放。 */
export type RunKind = 'history' | 'signed' | 'corrected'

export type Snapshot = {
  id: string
  at: string
  scenario: string
  parameters: Parameters
  inputs: string[]
  records: Item[]
  result: Result
  kind: RunKind
  /** 同一道同一局的关联标识：更正回放指向原签发凭证。 */
  gameId: string
  /** 关联的原签发演算 id（仅更正回放使用）。 */
  basedOn?: string
}
export type Handoff = { runId: string; at: string; note: string }
export type State = { items: Item[]; runs: Snapshot[]; handoffs: Handoff[]; role: Role }

/** 按格存放的投球数据（rolls 为逐球击瓶数）。 */
export type FrameSheet = { frame: number; rolls: number[] }

/** 热身点名建议。 */
export type WarmupAdvice = {
  recommended: string
  other: string
  basis: string
  risk: string
  signedLeader: string
  projectedLeader: string
  conflict: boolean
  disclaimer: string
}
