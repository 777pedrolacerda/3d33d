import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { validateBytes } from 'gltf-validator'
import { ids, parts, profiles } from '../src/parts'
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const url = test.info().project.use.baseURL!
  if (test.info().project.use.offline) {
    // Feed the single HTML response from disk, with no network or asset server.
    await page.route(url, route => route.fulfill({path:'dist-offline/index.html',contentType:'text/html'}))
    page.on('request', request => {
      if (request.url() !== url && /^(https?|file):/.test(request.url())) errors.push(request.url())
    })
  }
  await page.goto(url)
  await expect(page.locator('#leds div[data-state="1"]')).toHaveCount(7)
})
test.afterEach(() => expect(errors).toEqual([]))

async function file(page: Page, button: string) {
  const download = page.waitForEvent('download')
  await page.click(button)
  const result = await download
  const name = test.info().outputPath(result.suggestedFilename())
  await result.saveAs(name)
  return readFile(name)
}
test('Câmera, seleção por raio, animação e navegação', async ({ page }) => {
  const canvas = page.locator('#scene')
  const dims = (await canvas.boundingBox())!
  const x = dims.width / 2,
    y = dims.y + dims.height / 2
  const shot = () => canvas.screenshot()
  const start = await shot()
  await page.screenshot({path:test.info().outputPath('studio.png')})
  await page.mouse.click(x, y)
  await expect(page.locator('#selection h2')).toHaveText('Carcaça direita')
  await page.click('#info')
  for (const button of ['left', 'right'] as const) {
    const before = await shot()
    await page.mouse.move(x, y)
    await page.mouse.down({ button })
    await page.mouse.move(x + 60, y + 20, { steps: 3 })
    await page.mouse.up({ button })
    expect((await shot()).equals(before)).toBeFalsy()
  }
  await page.click('#plus')
  const closer = await shot()
  await page.click('#minus')
  expect((await shot()).equals(closer)).toBeFalsy()
  await page.click('#home')
  await page.waitForTimeout(1000)
  await page.click('#spin')
  await page.waitForTimeout(800)
  await page.click('#spin')
  expect((await shot()).equals(start)).toBeFalsy()
  await page.selectOption('#view', 'Traseira')
  await page.waitForTimeout(1100)
  const back = await shot()
  expect(back.equals(start)).toBeFalsy()
  await page.click('[data-mode="exploded"]')
  await page.waitForTimeout(1200)
  const exploded = await shot()
  await page.screenshot({path:test.info().outputPath('exploded.png')})
  expect(back.equals(exploded)).toBeFalsy()
  await page.click('[data-mode="assembled"]')
  await page.waitForTimeout(1200)
  expect(exploded.equals(await shot())).toBeFalsy()
  await page.click('#help')
  await expect(page.locator('#guide')).toBeVisible()
  await page.click('#close')
  await page.click('#hide')
  await expect(page.locator('aside')).toBeHidden()
  await page.click('#show')
  await expect(page.locator('aside')).toBeVisible()
  await page.click('#full')
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true)
  await page.click('#full')
})
test('Simulador, foco, transparência e arquivos GLB e PNG', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  for (const [name, code] of Object.entries(profiles)) {
    await page.selectOption('#profile', name)
    expect(
      await page
        .locator('#leds div')
        .evaluateAll((list) => list.map((el) => el.getAttribute('data-state')).join('')),
    ).toBe(code)
  }
  await page.click('#switch')
  await expect(page.locator('#leds div[data-state="0"]')).toHaveCount(9)
  await page.click('#switch')
  await page.selectOption('#profile', 'Operação normal')
  const png = await file(page, '#png')
  expect(png.toString('ascii', 1, 4)).toBe('PNG')
  expect(png.length).toBeGreaterThan(30000)
  const glb = await file(page, '#glb')
  expect(glb.toString('ascii', 0, 4)).toBe('glTF')
  const result = await validateBytes(new Uint8Array(glb), { maxIssues: 20 })
  console.log(
    'GLB',
    glb.length,
    result.issues.numErrors,
    result.issues.numWarnings,
    result.issues.messages.slice(0, 4),
  )
  expect(result.issues.numErrors).toBe(0)
  expect(result.issues.numWarnings).toBe(0)
  const doc = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
  expect(doc.nodes.filter((n) => n.extras?.id).map((n) => n.extras.id)).toEqual(ids)
  expect(doc.images.length).toBeGreaterThan(9)
  await page.click('#tree')
  await expect(page.locator('#list button')).toHaveCount(ids.length)
  for (const id of ['lan4', 'rf', 'board', 'cooler', 'ant1'] as const) {
    await page.click('[data-id="' + id + '"]')
    await expect(page.locator('#selection h2')).toHaveText(parts[id][0])
  }
  await expect(page.locator('[data-mode="transparent"]')).toHaveAttribute('aria-pressed', 'true')
  await page.click('#focus')
  await page.click('#clear')
  await expect(page.locator('#selection')).toBeHidden()
})
test('Tela móvel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('#show')
  await page.click('#tree')
  await page.click('[data-id="tel1"]')
  await expect(page.locator('#selection')).toBeVisible()
  await page.click('#focus')
  await expect(page.locator('aside')).toBeHidden()
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390)
})
