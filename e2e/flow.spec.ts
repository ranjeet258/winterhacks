import { test, expect, type Page } from '@playwright/test'
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
async function code(p: Page) {
  await click(p, 'Show handoff code')
  await expect(p.locator('.qr b')).toBeVisible()
  return (await p.locator('.qr b').innerText()).trim()
}
async function verify(p: Page, c: string, label = 'Confirm delivery') {
  await p.getByPlaceholder('000000').fill(c)
  await click(p, label)
}
async function claim(p: Page) {
  await p.locator('.suggestion').click()
  await p.getByPlaceholder('Your first name').fill('Shreya')
  await click(p, 'Claim pickup')
  await expect(p.getByText(/Pickup reserved ·/)).toBeVisible()
}
test('demo: radius, reroute, two receipts and certificate export', async ({ page: p }) => {
  await p.goto('/')
  await expect(p.locator('.post')).toHaveCount(7)
  await click(p, '10 km')
  await expect(p.locator('.post')).toHaveCount(9)
  await click(p, '5 km')
  await claim(p)
  await verify(p, await code(p), 'Confirm pickup')
  await expect(p.getByText(/In transit ·/)).toBeVisible()
  await click(p, 'Edit need')
  await p.getByRole('spinbutton').fill('2')
  await click(p, 'Update request')
  await click(p, 'Accept updated route')
  await verify(p, await code(p))
  await expect(p.locator('.stops')).toContainText('Received')
  await verify(p, await code(p))
  await click(p, 'See certificates')
  await expect(p.locator('.awardCard')).toHaveCount(4)
  await p.locator('.awardCard').first().click()
  await click(p, 'Social card')
  await expect(p.getByRole('checkbox')).not.toBeChecked()
  const promise = p.waitForEvent('download')
  await click(p, 'Save PNG')
  expect((await promise).suggestedFilename()).toContain('card.png')
})
async function post(p: Page, offer: boolean) {
  await p.goto('/?board=community')
  await click(p, offer ? 'Donate clothes' : 'Report a need')
  await p.getByLabel('Quantity').fill('3')
  await p.getByPlaceholder('First name or alias').fill(offer ? 'Sam' : 'Raj')
  await p.locator('textarea').fill('Library gate at five')
  await p.locator('dialog input[type=checkbox]').last().check()
  await click(p, offer ? 'Post donation' : 'Post need')
  await expect(p.locator('.box .post')).toBeVisible()
}
test('three separate devices: direct outreach, private messages and confirmed receipts', async ({
  browser,
}) => {
  const [donor, reporter, v] = await Promise.all(
    [1, 2, 3].map(() => browser.newPage({ viewport: { width: 390, height: 844 } })),
  )
  await post(donor, true)
  await post(reporter, false)
  await v.goto('/?board=community')
  await expect(v.locator('.post')).toHaveCount(2)
  await click(v, 'Map')
  await claim(v)
  await donor.locator('.listRow').click()
  await donor.locator('summary').click()
  await donor.locator('details input').fill('I am at the gate')
  await click(donor, 'Send')
  await v.locator('summary').first().click()
  await expect(v.getByText(/I am at the gate/)).toBeVisible()
  await verify(v, await code(donor), 'Confirm pickup')
  await expect(v.getByText(/In transit ·/)).toBeVisible()
  await reporter.locator('.listRow').click()
  await verify(v, await code(reporter))
  await click(v, 'See certificates')
  await expect(v.locator('.awardCard')).toHaveCount(1)
  for (const p of [donor, reporter]) {
    await click(p, 'Close')
    await click(p, 'Certificates')
    await expect(p.locator('.awardCard')).toHaveCount(1)
  }
  for (const p of [donor, reporter, v]) await p.close()
})
