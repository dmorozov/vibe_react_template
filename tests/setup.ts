import { spawn, ChildProcess } from 'child_process'
import { chromium, Browser } from 'playwright'
import { beforeAll, afterAll } from 'vitest'

let devServer: ChildProcess | null = null
let browser: Browser | null = null

const DEV_SERVER_PORT = 5173
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`

async function waitForServer(url: string, timeout = 30000): Promise<void> {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Server not ready yet
    }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Server at ${url} did not start within ${timeout}ms`)
}

beforeAll(async () => {
  // Start the Vite dev server
  console.log('Starting Vite dev server...')
  devServer = spawn('npm', ['run', 'dev'], {
    cwd: process.cwd(),
    stdio: 'pipe',
    shell: true,
    detached: true,
  })

  devServer.stdout?.on('data', (data) => {
    const output = data.toString()
    if (process.env.DEBUG) {
      console.log('[vite]', output)
    }
  })

  devServer.stderr?.on('data', (data) => {
    const output = data.toString()
    if (process.env.DEBUG) {
      console.error('[vite:err]', output)
    }
  })

  // Wait for the server to be ready
  await waitForServer(DEV_SERVER_URL)
  console.log('Vite dev server is ready')

  // Launch browser once for all tests
  console.log('Launching Playwright browser...')
  browser = await chromium.launch({
    headless: true,
  })

  // Store browser in globalThis for tests to access
  ;(globalThis as { __BROWSER__?: Browser }).__BROWSER__ = browser
  ;(globalThis as { __BASE_URL__?: string }).__BASE_URL__ = DEV_SERVER_URL
})

afterAll(async () => {
  // Close browser
  if (browser) {
    console.log('Closing browser...')
    await browser.close()
  }

  // Kill dev server and all child processes
  if (devServer && devServer.pid) {
    console.log('Stopping Vite dev server...')
    // Kill the entire process group (negative pid) to ensure all child processes are terminated
    try {
      process.kill(-devServer.pid, 'SIGTERM')
    } catch {
      // Process group may already be dead
    }

    // Wait for process to exit
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        try {
          process.kill(-devServer!.pid!, 'SIGKILL')
        } catch {
          // Process group may already be dead
        }
        resolve()
      }, 5000)

      devServer?.on('exit', () => {
        clearTimeout(timeout)
        resolve()
      })
    })
  }
})
