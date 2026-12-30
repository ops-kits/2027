import { existsSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// YouTube is blocked, so the tests do not depend on it. The last test uses the real one.
const noTube = (page: Page) => page.route('**/*youtube.com/**', (route) => route.abort())

const film = (page: Page, key: string) => page.evaluate((k) => (window as any).film.state[k], key)
const go = (page: Page, position: number) => page.evaluate((p) => scrollTo(0, (window as any).film.yOf(p)), position)

test('plays from the foggy window to the new year', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await noTube(page)
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('ERR_FAILED') && errors.push(m.text()))
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`))

  // On a phone the save button opens the share menu: catch the picture instead of opening the real menu.
  await page.addInitScript(() => {
    navigator.canShare = () => true
    navigator.share = async (data) => void ((window as any).shared = data?.files?.[0])
  })

  await page.goto('/')
  await page.waitForSelector('body.ready', { timeout: 40_000 })
  expect(await film(page, 'opened')).toBe(false)

  await page.waitForTimeout(1500)
  await page.touchscreen.tap(200, 200)
  await expect.poll(() => film(page, 'opened')).toBe(true)
  await expect.poll(() => film(page, 'part')).toBe(0) // the sad part of the song
  await expect.poll(() => film(page, 'vol'), { timeout: 9000 }).toBeCloseTo(0.6) // our own song: YouTube is blocked here

  await go(page, 2.25)
  for (const stage of [3, 7, 10]) {
    await page.locator('#chips button').first().tap()
    await expect.poll(() => film(page, 'stage'), { timeout: 9000 }).toBe(stage)
  }
  await expect(page.locator('#who')).toHaveText('អូនគេ')

  await go(page, 6.5)
  await expect.poll(() => film(page, 'part')).toBe(1) // midnight: the chorus

  await go(page, 9.2)
  await expect(page.locator('#by')).toBeVisible()
  await page.locator('#save').tap()
  await expect.poll(() => page.evaluate(() => (window as any).shared?.name)).toBe('happy-new-year-2027.png')
  expect(await page.evaluate(() => (window as any).shared.size)).toBeGreaterThan(100_000)
  await page.screenshot({ path: 'test-results/end.png' })

  await page.locator('#again').tap()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  expect(errors).toEqual([])
})

test('the published site never contains the private song', async ({ page }) => {
  expect(existsSync('.output/public/private')).toBe(false)
  await page.goto('/')
  const credits = await page.locator('#by').getAttribute('href')
  expect(await (await page.request.get(credits!)).text()).toContain('Kevin MacLeod')
})

test('starts the fireworks by itself at the real midnight', async ({ page }) => {
  await noTube(page)
  await page.addInitScript(() => {
    const now = Date.now.bind(Date)
    Date.now = () => now() + ((window as any).shift ?? 0)
  })
  await page.goto('/')
  await page.waitForSelector('body.ready', { timeout: 40_000 })
  await page.waitForTimeout(1500)
  await page.touchscreen.tap(200, 200)
  await expect.poll(() => film(page, 'opened')).toBe(true)
  await page.evaluate(() => ((window as any).shift = Date.UTC(2026, 11, 31, 17) - 7000 - Date.now()))
  await expect(page.locator('body')).toHaveClass(/last/)
  await page.waitForTimeout(3000)
  await page.screenshot({ path: 'test-results/last-seconds.png' })
  await expect.poll(() => film(page, 'part'), { timeout: 9000 }).toBe(1)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: 'test-results/midnight.png' })
})

test('has a link preview with a picture', async ({ page, request }) => {
  const html = await (await request.get('/')).text() // what Facebook reads: no JavaScript
  for (const tag of ['og:title', 'og:description', 'og:url', 'twitter:card', 'rel="canonical"'])
    expect(html).toContain(tag)
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? ''
  expect(image).toMatch(/^https:/)
  await page.goto(new URL(image).pathname)
  const size = await page.locator('img').evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])
  expect(size).toEqual([1200, 630])
})

test("plays the band's own YouTube video, with nothing on top of it", async ({ page }) => {
  await page.goto('/')
  await page.waitForSelector('body.ready', { timeout: 40_000 })
  await page.waitForTimeout(3000)
  await page.touchscreen.tap(200, 200)
  await expect.poll(async () => (await film(page, 'tube')).state, { timeout: 15_000 }).toBe('playing')
  await expect.poll(async () => (await film(page, 'tube')).volume).toBe(60)
  expect(await film(page, 'vol')).toBeLessThan(0.01)

  for (const position of [0, 2.95, 6.5, 9.2]) {
    await go(page, position)
    await page.waitForTimeout(2600)
    const player = await page.evaluate(() => {
      const r = document.querySelector('#tube')!.getBoundingClientRect()
      const spots = [0.03, 0.5, 0.97].flatMap((x) => [0.03, 0.5, 0.97].map((y) => [x, y] as const))
      const free = spots.every(
        ([x, y]) => document.elementFromPoint(r.x + r.width * x, r.y + r.height * y)?.id === 'tube',
      )
      return { width: r.width, height: r.height, free, inside: r.top >= 0 && r.bottom <= innerHeight }
    })
    expect(player, `at ${position}`).toEqual({ width: 200, height: 200, free: true, inside: true })
    await page.screenshot({ path: `test-results/tube-${position}.png` })
  }
  expect((await film(page, 'tube')).time).toBeGreaterThan(66) // the chorus since midnight
  await page.locator('#snd').tap()
  expect(await page.locator('#snd').getAttribute('aria-pressed')).toBe('false')
})
