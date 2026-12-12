<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Item, Snapshot } from '../core/types'
import { fields } from '../domain/records'
import { controls } from '../domain/controls'

const props = defineProps<{ run: Snapshot; current: Item[] }>()
const changedOnly = ref(false)
const audit = computed(() => {
  const live = new Map(props.current.map(row => [row.id, row]))
  return props.run.records.map(item => {
    const now = live.get(item.id)
    const values = [
      { label: '名称', before: item.name, after: now?.name },
      { label: '分组', before: item.group, after: now?.group },
      ...fields.map(f => ({ label: [f.label, f.unit].filter(Boolean).join(' / '), before: item.values[f.key], after: now?.values[f.key] })),
      { label: '备注', before: item.note, after: now?.note },
    ]
    const changed = !now || values.some(v => v.before !== v.after)
    return { item, values, changed, deleted: !now }
  })
})
const changes = computed(() => audit.value.filter(entry => entry.changed))
</script>
<template>
  <section class="panel audit" data-testid="input-audit">
    <h2>演算原件</h2>
    <p v-for="f in controls" :key="f.key">{{ f.label }} · {{ run.parameters[f.key] }} {{ f.unit }}</p>
    <label><input type="checkbox" v-model="changedOnly" /> 只看演算后有变动的记录（{{ changes.length }}）</label>
    <p v-if="changedOnly && !changes.length">本次所用记录均未改动。</p>
    <details v-for="entry in changedOnly ? changes : audit" :key="entry.item.id">
      <summary>{{ entry.item.name }} · {{ entry.deleted ? '已删除' : entry.changed ? '已修改' : '一致' }}</summary>
      <div v-for="v in entry.values" :key="v.label">
        <small>{{ v.label }}</small> {{ v.before || (v.before === 0 ? 0 : '空') }}
        <strong v-if="!entry.deleted && v.before !== v.after">现为 {{ v.after ?? '空' }}</strong>
      </div>
    </details>
  </section>
</template>
<style scoped>
.audit { overflow-wrap: anywhere; }
.audit p { margin: .25em 0; }
.audit label { display: block; margin-block: 1em; }
details { border-top: 1px solid var(--line); padding-block: .55em; }
summary { cursor: pointer; }
details div { margin-top: .4rem; }
strong { color: var(--warn); }
</style>
