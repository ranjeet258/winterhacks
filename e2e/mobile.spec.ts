import { test, expect, devices } from '@playwright/test'

for (const model of ['iPhone SE', 'Pixel 7']) {
  test('touch journey · ' + model, async ({browser}, info) => {
    const p = await browser.newPage({...devices[model], baseURL: String(info.project.use.baseURL)})
    const tap = (name: string) => p.getByRole('button',{name,exact:true}).tap()
    const fits = async () => {
      expect(await p.evaluate(() => [document.documentElement,...document.querySelectorAll('dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1))).toBe(true)
    }
    await p.goto('/')
    if (model === 'iPhone SE') {
      await p.setViewportSize({width:320,height:568})
      await expect(p.locator('.post')).toHaveCount(7)
      await fits()
      await tap('Report a need')
      await fits()
      await tap('Close')
      await p.setViewportSize(devices[model].viewport)
    }
    await expect(p.locator('.post')).toHaveCount(7)
    await fits()
    await tap('How Raahat works')
    await expect(p.locator('video')).toHaveAttribute('src', '/tour.mp4')
    await expect(p.locator('video')).toHaveAttribute('preload', 'none')
    await fits()
    await tap('Try the demo')
    await expect(p.locator('dialog')).toHaveCount(0)
    await tap('Report a need')
    await tap('NGO request')
    await fits()
    await tap('Close')
    await tap('Donate clothes')
    await fits()
    await tap('Close')
    await tap('10 km')
    await expect(p.locator('.post')).toHaveCount(9)
    await tap('5 km')
    await tap('Map')
    await tap('Zoom in')
    await tap('Recenter map')
    await p.locator('.suggestion').tap()
    await fits()
    await p.getByPlaceholder('Your first name').fill('Asha')
    await tap('Claim pickup')
    for(const action of ['Confirm pickup','Confirm delivery']){
      await tap('Show handoff code')
      await fits()
      await p.getByPlaceholder('000000').fill(await p.locator('.qr b').innerText())
      await tap(action)
    }
    await tap('See certificates')
    await p.locator('.awardCard').first().tap()
    await tap('Social card')
    await fits()
    await expect(p.getByRole('checkbox')).not.toBeChecked()
    await p.close()
  })
}
