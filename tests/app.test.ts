import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Page, BrowserContext } from 'playwright'
import { createPage, navigateTo, waitForApp } from './fixtures'

describe('App Integration Tests', () => {
  let page: Page
  let context: BrowserContext

  beforeAll(async () => {
    const result = await createPage()
    page = result.page
    context = result.context
  })

  afterAll(async () => {
    await context.close()
  })

  describe('Counter functionality', () => {
    it('should load the app and display the title', async () => {
      await navigateTo(page, '/')
      await waitForApp(page)

      const title = await page.textContent('h1')
      expect(title).toBe('Gemini MCP Verify Demo')
    })

    it('should display initial counter value of 0', async () => {
      await navigateTo(page, '/')
      await waitForApp(page)

      const button = page.getByTestId('counter-btn')
      const buttonText = await button.textContent()
      expect(buttonText).toBe('count is 0')
    })

    it('should increment counter when button is clicked', async () => {
      await navigateTo(page, '/')
      await waitForApp(page)

      const button = page.getByTestId('counter-btn')

      // Click once
      await button.click()
      await page.waitForFunction(
        () => document.querySelector('[data-testid="counter-btn"]')?.textContent === 'count is 1'
      )
      expect(await button.textContent()).toBe('count is 1')

      // Click again
      await button.click()
      await page.waitForFunction(
        () => document.querySelector('[data-testid="counter-btn"]')?.textContent === 'count is 2'
      )
      expect(await button.textContent()).toBe('count is 2')

      // Click a third time
      await button.click()
      await page.waitForFunction(
        () => document.querySelector('[data-testid="counter-btn"]')?.textContent === 'count is 3'
      )
      expect(await button.textContent()).toBe('count is 3')
    })

    it('should have the counter button visible and clickable', async () => {
      await navigateTo(page, '/')
      await waitForApp(page)

      const button = page.getByTestId('counter-btn')
      const isVisible = await button.isVisible()
      const isEnabled = await button.isEnabled()

      expect(isVisible).toBe(true)
      expect(isEnabled).toBe(true)
    })

    it('should show count of 5 after clicking button 5 times', async () => {
      await navigateTo(page, '/')
      await waitForApp(page)

      const button = page.getByTestId('counter-btn')

      // Verify initial state
      expect(await button.textContent()).toBe('count is 0')

      // Click 5 times
      for (let i = 1; i <= 5; i++) {
        await button.click()
        await page.waitForFunction(
          (expectedCount: number) =>
            document.querySelector('[data-testid="counter-btn"]')?.textContent === `count is ${expectedCount}`,
          i
        )
      }

      // Verify final count is 5
      const finalText = await button.textContent()
      expect(finalText).toBe('count is 5')
    })
  })

  describe('Page structure', () => {
    it('should have the main container', async () => {
      await navigateTo(page, '/')
      await waitForApp(page)

      const container = page.locator('.container')
      const isVisible = await container.isVisible()
      expect(isVisible).toBe(true)
    })

    it('should display HMR instruction text', async () => {
      await navigateTo(page, '/')
      await waitForApp(page)

      const hmrText = page.locator('text=Edit')
      const isVisible = await hmrText.isVisible()
      expect(isVisible).toBe(true)
    })
  })
})
