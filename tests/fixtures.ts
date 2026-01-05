import { Browser, Page, BrowserContext } from 'playwright'

/**
 * Get the shared browser instance from global setup
 */
export function getBrowser(): Browser {
  const browser = (globalThis as { __BROWSER__?: Browser }).__BROWSER__
  if (!browser) {
    throw new Error('Browser not initialized. Make sure global setup ran correctly.')
  }
  return browser
}

/**
 * Get the base URL for the dev server
 */
export function getBaseUrl(): string {
  const baseUrl = (globalThis as { __BASE_URL__?: string }).__BASE_URL__
  if (!baseUrl) {
    throw new Error('Base URL not set. Make sure global setup ran correctly.')
  }
  return baseUrl
}

/**
 * Create a new page with a fresh context for isolated testing
 */
export async function createPage(): Promise<{ page: Page; context: BrowserContext }> {
  const browser = getBrowser()
  const context = await browser.newContext()
  const page = await context.newPage()
  return { page, context }
}

/**
 * Navigate to a path on the dev server
 */
export async function navigateTo(page: Page, path: string = '/'): Promise<void> {
  const baseUrl = getBaseUrl()
  const url = new URL(path, baseUrl).toString()
  await page.goto(url, { waitUntil: 'networkidle' })
}

/**
 * Wait for the React app to hydrate
 */
export async function waitForApp(page: Page): Promise<void> {
  await page.waitForSelector('#root', { state: 'attached' })
  // Give React a moment to hydrate
  await page.waitForTimeout(100)
}
