# Vibe Programming Bootstrap Project

A React + Vite project configured for "Vibe Programming" with AI-assisted development and testing.

## Architecture

This project uses a dual approach for browser interaction:

1. **DevTools/Puppeteer MCP Server** - Real-time "AI eyes" for interactive development
2. **Vitest + Playwright** - Integration testing for automated verification

## Quick Start

```bash
npm install
npm run dev
```

## AI CLI Tools

### Claude Code

**Terminal:**
```bash
curl -fsSL https://claude.ai/install.sh | bash
claude --dangerously-skip-permissions
```

**VSCode:**
```
ext install anthropic.claude-code
```

### Gemini CLI

```bash
npm install -g @google/gemini-cli
gemini --yolo
```

## Testing

### Integration Tests (Vitest + Playwright)

Run integration tests that automatically start the dev server and browser:

```bash
npm test              # Run tests once
npm run test:watch    # Watch mode for development
npm run test:ui       # Visual UI for test debugging
npm run test:debug    # Verbose output for debugging
```

**Test structure:**
- `tests/setup.ts` - Manages Vite dev server and browser lifecycle
- `tests/fixtures.ts` - Shared helpers for page creation and navigation
- `tests/app.test.ts` - Integration tests for the application

**Writing tests:**
```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Page, BrowserContext } from 'playwright'
import { createPage, navigateTo, waitForApp } from './fixtures'

describe('My Feature', () => {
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

  it('should work correctly', async () => {
    await navigateTo(page, '/')
    await waitForApp(page)

    const button = page.getByTestId('my-button')
    await button.click()

    expect(await button.textContent()).toBe('Clicked!')
  })
})
```

## Example AI Prompts

Here are example prompts to drive your "Vibe Programming" workflow using the MCP server.

### 1. The "Did I Break It?" Sanity Check

**Use Case:** You just did a big refactor or dependency update.

> "Navigate to `http://localhost:5173`. Take a screenshot of the homepage and check the browser console for any startup errors or warnings. Tell me if the app loaded clean."

### 2. Visual CSS Verification

**Use Case:** You changed a color or margin and want to confirm it looks right.

> "I just updated the styling for the `.card` class. Navigate to the app, take a screenshot, and describe the visual appearance of the card element. Does it look like it has padding?"

### 3. Interaction Testing (The "Clicker")

**Use Case:** Verifying state logic (e.g., the counter).

> "Go to the app. Find the button with `data-testid='counter-btn'`. Click it 3 times. Then, take a screenshot to confirm the counter is now at 3."

### 4. DOM/Content Inspection

**Use Case:** Verifying dynamic text that might not be obvious in a screenshot.

> "Navigate to localhost:5173. Use `evaluate_js` to return the `innerText` of the `<h1>` tag. I want to make sure the title matches 'Gemini MCP Verify Demo' exactly."

### 5. Debugging "Silent" Failures

**Use Case:** The UI looks fine, but a button isn't working.

> "I suspect the counter button is throwing an error. Click `[data-testid='counter-btn']` once, then immediately retrieve the console logs. Are there any stack traces or exceptions?"

### 6. The "Implement & Verify" Loop (Vibe Coding Core)

**Use Case:** Asking the AI to write code AND check its own work.

> "Add a new button to `App.tsx` below the counter that says 'Reset'. Add an onClick handler to set count to 0. Once you've written the code, navigate to the app, click the 'count' button twice, then click your new 'Reset' button, and verify the count goes back to 0."

### 7. Responsive/Layout Logic

**Use Case:** Checking if elements exist or are visible.

> "Navigate to the app. Use `evaluate_js` to check the `getBoundingClientRect().top` of the `.card` div. Ensure it is positioned correctly on the page."

### 8. Form/Input Simulation

**Use Case:** Simulating typing in form fields.

> "There is an input field `#username`. Run a script to set its value to 'TestUser', then click the submit button. Check the console logs to see if the form submission message appeared."

### 9. State Persistence Check

**Use Case:** Verifying if a reload wipes state (as expected in this simple app).

> "Click the counter button 5 times. Then navigate to `http://localhost:5173` again (triggering a refresh). Take a screenshot. The counter should be back to 0. Confirm this."

### 10. The "Blind" Accessibility Check

**Use Case:** Checking basics without seeing the screen.

> "Navigate to the page. Run a script to list all `button` elements and their `aria-label` or inner text. I want to make sure every interactive element has a human-readable label."

## DevContainer Setup

On rebuild (`postCreateCommand`):
- `npm install` - Installs dependencies including Playwright
- `npx playwright install chromium` - Installs Chromium browser

The container includes dependencies for headless Chrome and is configured with `--cap-add=SYS_ADMIN` for browser stability.

## Project Structure

```
.
├── src/
│   ├── App.tsx          # Main React component with counter
│   └── main.tsx         # React entry point
├── tests/
│   ├── setup.ts         # Test setup (server + browser lifecycle)
│   ├── fixtures.ts      # Shared test helpers
│   └── app.test.ts      # Integration tests
├── vitest.config.ts     # Vitest configuration
├── vite.config.ts       # Vite configuration
└── package.json
```
