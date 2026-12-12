import { expect, test, type Page } from '@playwright/test'

const DEBUG = 'xuzhe:debug'

async function freshContext(browser: import('@playwright/test').Browser) {
  const context = await browser.newContext()
  await context.addInitScript((key) => localStorage.setItem(key, '1'), DEBUG)
  const page = await context.newPage()
  await page.goto('/')
  await page.waitForFunction(() => (window as any).__bowlingDebug)
  await page.evaluate(() => (window as any).__bowlingDebug.reset())
  await page.reload()
  await page.waitForLoadState('networkidle')
  return { context, page }
}

async function editFrame(page: Page, frame: number, rolls: string) {
  await page.goto('/records')
  await page.getByTestId(`edit-frame-${frame}`).click()
  const input = page.locator('input[name="rolls"]')
  await input.fill(rolls)
  await page.getByTestId('editor-save').click()
  await expect(page.getByTestId('editor-error')).toHaveCount(0)
}

test.describe('环道球社 · 并发更正、整局回放与热身点名', () => {
  test('首次装载即有 1793 次甲道整局复核，最近一次为已签发的 177 分凭证', async ({ browser }) => {
    const { context, page } = await freshContext(browser)
    const state = await page.evaluate(() => (window as any).__bowlingDebug.state())
    expect(state.runs).toHaveLength(1793)
    const signed = state.runs.find((r: any) => r.kind === 'signed')
    expect(signed).toBeTruthy()
    expect(signed.result.headline).toContain('已结 177 分')
    expect(state.handoffs.some((h: any) => h.runId === signed.id)).toBe(true)
    expect(state.runs.filter((r: any) => r.kind === 'history')).toHaveLength(1792)
    await context.close()
  })

  test('两个录入页并发更正不同格互不覆盖，重开后两格都保留更正球数', async ({ browser }) => {
    const { context, page } = await freshContext(browser)
    const pageA = await context.newPage()
    const pageB = await context.newPage()
    const replay = await context.newPage()
    await pageA.goto('/records')
    await pageB.goto('/records')
    await replay.goto('/workbench')
    await Promise.all([pageA.waitForLoadState('networkidle'), pageB.waitForLoadState('networkidle'), replay.waitForLoadState('networkidle')])

    // 两位录入员同时开始编辑：一人改第七格 0,0 先保存，另一人改第十格 8,1 后保存。
    await pageA.getByTestId('edit-frame-7').click()
    await pageB.getByTestId('edit-frame-10').click()
    await pageA.locator('input[name="rolls"]').fill('0,0')
    await pageB.locator('input[name="rolls"]').fill('8,1')
    await pageA.getByTestId('editor-save').click()
    await expect(pageA.getByTestId('editor-error')).toHaveCount(0)
    await pageB.getByTestId('editor-save').click()
    await expect(pageB.getByTestId('editor-error')).toHaveCount(0)

    // 重开逐格投球：两格更正都必须在，第七格不能回退成 2,3。
    const reopened = await context.newPage()
    await reopened.goto('/records')
    await expect(reopened.getByTestId('frame-cell-7-rolls')).toHaveText('0,0')
    await expect(reopened.getByTestId('frame-cell-10-rolls')).toHaveText('8,1')

    // 原来就开着的奖励回放页点“回放投球”：不得再出现“浏览器无法保存本次更改”。
    await replay.getByTestId('replay-button').click()
    await expect(replay.getByTestId('replay-error')).toHaveCount(0)
    await expect(replay.getByTestId('replay-status')).toBeVisible()

    // 关掉三个页面再打开：1793 次旧演算与新的 152 分回放都在。
    await pageA.close()
    await pageB.close()
    await replay.close()
    const after = await context.newPage()
    await after.goto('/handoff')
    await expect(after.getByTestId('run-count')).toContainText('1794')
    const state = await after.evaluate(() => (window as any).__bowlingDebug.state())
    expect(state.runs).toHaveLength(1794)
    expect(state.runs.filter((r: any) => r.kind === 'history')).toHaveLength(1792)
    const corrected = state.runs.find((r: any) => r.kind === 'corrected')
    expect(corrected.result.headline).toContain('已结 152 分')
    const signed = state.runs.find((r: any) => r.kind === 'signed')
    expect(signed.result.headline).toContain('已结 177 分')

    await after.goto('/records')
    await expect(after.getByTestId('frame-cell-7-rolls')).toHaveText('0,0')
    await expect(after.getByTestId('frame-cell-10-rolls')).toHaveText('8,1')
    await context.close()
  })

  test('未产生更正回放前不提前点名；回放后建议才出现且不改变正式结果', async ({ browser }) => {
    const { context, page } = await freshContext(browser)
    await page.goto('/workbench')
    await expect(page.getByTestId('warmup-advice')).toHaveCount(0)
    await editFrame(page, 7, '0,0')
    await editFrame(page, 10, '8,1')
    await page.goto('/workbench')
    await expect(page.getByTestId('warmup-advice')).toHaveCount(0)
    await page.getByTestId('replay-button').click()
    await expect(page.getByTestId('warmup-advice')).toBeVisible()
    await expect(page.getByTestId('warmup-recommended')).toHaveText('乙道')
    await context.close()
  })

  test('回放后更正分数与热身点名建议一起出现，点名乙道并写明依据和风险', async ({ browser }) => {
    const { context, page } = await freshContext(browser)
    await editFrame(page, 7, '0,0')
    await editFrame(page, 10, '8,1')
    await page.goto('/workbench')

    // 在页面内测量：计时起点与真实点击放在同一个 JS 任务里，
    // MutationObserver 记录建议面板与 152 分结论都进入 DOM 的时刻，
    // 因此数字只含应用自身耗时，不含 Playwright 命令往返。
    const elapsed = await page.evaluate(() => new Promise<number>((resolve) => {
      const start = performance.now()
      const observer = new MutationObserver(() => {
        const advice = document.querySelector('[data-testid="warmup-advice"]')
        const result = document.querySelector('[data-testid="result"] h2')
        if (advice && result && result.textContent?.includes('152')) {
          observer.disconnect()
          resolve(performance.now() - start)
        }
      })
      observer.observe(document.body, { childList: true, subtree: true })
      ;(document.querySelector('[data-testid="replay-button"]') as HTMLButtonElement).click()
    }))
    await expect(page.getByTestId('warmup-advice')).toBeVisible()
    await expect(page.locator('[data-testid="result"] h2').first()).toContainText('已结 152 分')
    expect(elapsed).toBeLessThan(300)

    await expect(page.getByTestId('warmup-recommended')).toHaveText('乙道')
    const basis = await page.getByTestId('warmup-basis').innerText()
    expect(basis).toContain('152')
    expect(basis).toContain('170')
    const risk = await page.getByTestId('warmup-risk').innerText()
    expect(risk).toContain('177')
    expect(risk).toContain('甲道')
    await expect(page.getByTestId('warmup-disclaimer')).toContainText('不改变正式晋级结果')
    await context.close()
  })

  test('原签发凭证导出的投球与 177 分保持原样，不受更正影响', async ({ browser }) => {
    const { context, page } = await freshContext(browser)
    await editFrame(page, 7, '0,0')
    await editFrame(page, 10, '8,1')
    await page.goto('/workbench')
    await page.getByTestId('replay-button').click()
    await expect(page.getByTestId('warmup-advice')).toBeVisible()

    await page.goto('/handoff')
    await page.getByTestId('open-signed-run').click()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('export-handoff').click(),
    ])
    const text = await download.path().then(p => p ? import('node:fs').then(fs => fs.readFileSync(p, 'utf8')) : '')
    const payload = JSON.parse(text)
    expect(payload.run.result.headline).toContain('已结 177 分')
    const frame7 = payload.run.records.find((r: any) => r.values.frame === 7)
    const frame10 = payload.run.records.find((r: any) => r.values.frame === 10)
    expect(frame7.values.rolls).toBe('2,3')
    expect(frame10.values.rolls).toBe('10,8,2')
    expect(payload.handoff).toBeTruthy()
    await context.close()
  })
})
