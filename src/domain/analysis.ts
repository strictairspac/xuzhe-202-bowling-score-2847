import type { Item, Parameters, Result, Finding, Mark } from '../core/types'

type Frame = { rolls: number[]; complete: boolean; bonus: number; kind: string }

function parse(text: string, final: boolean): Frame | string {
  if (!/^\s*\d{1,2}(?:\s*[,，]\s*\d{1,2}){0,2}\s*$/.test(text)) return '每球填 0 至 10，用逗号分隔。'
  const rolls = text.split(/[,，]/).map(Number)
  const [a,b,c] = rolls
  if (rolls.some(n => n>10)) return '单球超过十瓶。'
  if (a<10 && a+b>10) return '同一架球瓶合计超过十瓶。'
  const strike = a===10, spare = !strike && a+b===10
  const count = final ? (strike || spare ? 3 : 2) : (strike ? 1 : 2)
  if (rolls.length>count) return '该格没有额外投球资格。'
  if (final && strike && b<10 && b+c>10) return '末格第二球未全中，第三球只能击打余瓶。'
  return {rolls, complete:rolls.length===count, bonus:final ? 0 : strike ? 2 : spare ? 1 : 0,
    kind:strike ? '全中' : spare ? '补中' : rolls.length===1 ? '未投完' : '开格'}
}

export function evaluate(items: Item[], p: Parameters): Result {
  const until = Math.floor(Number(p.until)), target = Number(p.target)
  const frames: Frame[] = [], findings: Finding[] = [], marks: Mark[] = []
  let total = 0, settled = 0, blocked = ''
  for (let i=1; i<=until; i++) {
    const rows = items.filter(item => Number(item.values.frame)===i)
    const frame = rows.length===1 ? parse(String(rows[0].values.rolls),i===10) : rows.length ? '格号重复，请保留一条。' : '缺少投球记录。'
    if (typeof frame === 'string') { blocked = frame; break }
    frames.push(frame)
    if (!frame.complete) break
  }
  frames.forEach((frame,i)=>{
    const extra = frames.slice(i+1).flatMap(f=>f.rolls).slice(0,frame.bonus)
    const done = frame.complete && extra.length===frame.bonus
    const score = [...frame.rolls,...extra].reduce((sum,n)=>sum+n,0)
    if (done) {
      settled++
      total+=score
      marks.push({label:`第 ${i+1} 格`,value:total})
    }
    const reason = !frame.complete ? '等待本格后续球' : done ? `计 ${score} 分` : `待补 ${frame.bonus-extra.length} 球奖励`
    findings.push({id:`frame-${i+1}`,title:`第 ${i+1} 格 · ${frame.kind}`,value:done ? `${total} 分` : '待结',tone:done?'good':'warn',
      detail:`击倒 ${frame.rolls.join('、')} 瓶${extra.length ? '，后格奖励 '+extra.join(' + ') : ''}，${reason}。`})
  })
  if (blocked) findings.push({id:`frame-${frames.length+1}`,title:`第 ${frames.length+1} 格`,value:'中断',detail:blocked,tone:'warn'})
  for (const row of items) if (!Number.isInteger(row.values.frame)) findings.push({id:row.id,title:row.name,value:'忽略',detail:'格号应为整数。',tone:'warn'})
  return {headline:`回放至第 ${until} 格 · 已结 ${total} 分`,summary:'按连续有效记录计分。缺失或无效格之后的投球不参与奖励核算，待结格暂不累加。',
    metrics:[{label:'已结格',value:`${settled}/${until}`,detail:'奖励已全部到账'},
      {label:'待结格',value:String(frames.length-settled),detail:'已录入，仍需后续投球'},
      {label:'距目标',value:`${Math.max(0,target-total)} 分`,detail:`本局目标 ${target} 分`}],findings,
    plot:{title:'已结累计分',unit:'分',variant:'line',marks}}
}
