import { existsSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const state = (page: Page, key: string) => page.evaluate((k) => (window as any).happy[k], key)
const ready = (page: Page) => page.waitForSelector('#ask:not(.off)', { timeout: 30_000 })
const FRIEND = 'http://127.0.0.1:4027/happy' // not `localhost`, so this visitor is not the owner

test('the owner lights the packet and gets a link that only shows that name', async ({ page, context }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`))
  await page.addInitScript(() => {
    navigator.share = async (data) => void ((window as any).shared = data?.url)
  })
  await page.goto('/happy')
  await ready(page)
  await page.fill('#to', 'សុភា')
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'test-results/happy-start.png' })
  await page.touchscreen.tap(195, 420) // the cat; the first tap may only close the keyboard
  if ((await state(page, 'at')) < 0) await page.touchscreen.tap(195, 420)
  await page.waitForSelector('#end:not(.off)', { timeout: 15_000 })
  expect(await state(page, 'sound')).toBe('running')
  await page.waitForTimeout(800)
  await page.screenshot({ path: 'test-results/happy-name.png' })
  await page.click('#send')
  const link = new URL(await page.evaluate(() => (window as any).shared))
  expect(link.pathname).toBe('/happy')
  expect(link.search).not.toContain(encodeURIComponent('សុភា'))

  const friend = await context.newPage()
  await friend.goto(FRIEND + link.search)
  await ready(friend)
  expect(await friend.inputValue('#to')).toBe('សុភា')
  await expect(friend.locator('#to')).toBeHidden()
  await friend.click('#ask button')
  await friend.waitForSelector('#end:not(.off)', { timeout: 15_000 })
  await expect(friend.locator('#end button:visible')).toHaveText(['មើលម្តងទៀត'])
  await friend.close()
  expect(errors).toEqual([])
})

test('nobody else can write a name', async ({ page }) => {
  for (const search of ['', '?to=Boss', '?c=PCFSNVd3ZnpvZ55AmQ', '?me=wrong']) {
    await page.goto(FRIEND + search)
    await ready(page)
    expect(await state(page, 'maker')).toBe(false)
    expect(await page.inputValue('#to')).toBe('មិត្តភក្តិ')
    await expect(page.locator('#to')).toBeHidden()
  }
})

test('the key makes this browser the owner, and leaves the address', async ({ page }) => {
  test.skip(!existsSync('my-key.txt'), 'only on the computer that has the key')
  await page.goto(`${FRIEND}?me=${readFileSync('my-key.txt', 'utf8').trim()}`)
  await ready(page)
  await expect(page.locator('#to')).toBeVisible()
  await expect(page).toHaveURL(FRIEND)
  await page.goto(FRIEND) // remembered
  await ready(page)
  await expect(page.locator('#to')).toBeVisible()
})

test('the happy page has its own link preview', async ({ page, request }) => {
  const html = await (await request.get('/happy')).text()
  expect(html).toMatch(/property="og:url" content="https:[^"]+\/happy"/)
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? ''
  await page.goto(new URL(image).pathname)
  const size = await page.locator('img').evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])
  expect(size).toEqual([1200, 630])
})
