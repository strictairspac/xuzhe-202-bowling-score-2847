<script setup lang="ts">
import { computed } from 'vue'
import { useWorkspace, workspace } from '../store'

const app = useWorkspace()

const advice = computed(() => workspace.warmupAdvice())
const correctedRun = computed(() => app.state.runs.find(run => run.kind === 'corrected'))
const correctedTotal = computed(() => {
  const headline = correctedRun.value?.result.headline.match(/已结\s*(\d+)\s*分/)
  return headline ? Number(headline[1]) : workspace.correctedTotal()
})
</script>

<template>
  <section v-if="correctedRun" class="panel warmup-panel" data-testid="warmup-advice">
    <div class="actions">
      <h2>热身点名建议</h2>
      <StatusPill :tone="advice.conflict ? 'warn' : 'good'">{{ advice.conflict ? '两项诉求冲突' : '诉求一致' }}</StatusPill>
    </div>
    <p class="warmup-call">
      建议叫
      <strong data-testid="warmup-recommended">{{ advice.recommended }}</strong>
      使用唯一一条热身球道。
    </p>
    <ul class="warmup-lines">
      <li><span>依据的成绩</span><p data-testid="warmup-basis">{{ advice.basis }}</p></li>
      <li><span>另一人的风险</span><p data-testid="warmup-risk">{{ advice.risk }}</p></li>
      <li><span>更正回放结清</span><p data-testid="warmup-total">{{ correctedTotal }} 分（含第 7 格 0,0、第 10 格 8,1 两处更正）</p></li>
      <li><span>效力说明</span><p data-testid="warmup-disclaimer">{{ advice.disclaimer }}</p></li>
    </ul>
    <p class="warmup-foot">点名只安排热身时段，不改变正式晋级结果。</p>
  </section>
</template>

<style scoped>
.warmup-panel { border-color: color-mix(in oklch, var(--good) 45%, var(--line)); }
.warmup-call { font-size: 18px; margin-block: 10px 14px; }
.warmup-call strong { font-size: 26px; color: var(--good); padding: 0 4px; }
.warmup-lines { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.warmup-lines li { display: grid; grid-template-columns: 7em 1fr; gap: 10px; align-items: start; }
.warmup-lines span { color: var(--muted); font-size: 13px; padding-top: 2px; }
.warmup-lines p { margin: 0; }
.warmup-foot { margin-top: 14px; font-size: 13px; color: var(--warn); }
</style>
