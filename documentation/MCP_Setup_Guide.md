# MCP Server Setup Guide

This document explains how to configure the MCP (Model Context Protocol) servers for use with AI coding assistants (Claude Code and Gemini CLI) in this dev environment.

## Overview

MCP servers provide browser automation capabilities to AI assistants. This project configures two MCP servers:

- **Playwright MCP**: Browser automation via Playwright (recommended)
- **Chrome DevTools MCP**: Browser debugging via Chrome DevTools Protocol

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Dev Container                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────┐  │
│  │ Claude Code │    │ Gemini CLI  │    │  Vite Dev Server│  │
│  │             │    │             │    │   (port 5173)   │  │
│  └──────┬──────┘    └──────┬──────┘    └─────────────────┘  │
│         │                  │                                 │
│         └────────┬─────────┘                                 │
│                  ▼                                           │
│  ┌───────────────────────────────────────────────────────┐  │
│  │           Playwright MCP Server (port 9333)           │  │
│  │                http://localhost:9333/mcp              │  │
│  └───────────────────────────────────────────────────────┘  │
│                  │                                           │
│                  ▼                                           │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Chromium Browser (headless)              │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Configuration Files

### 1. Devcontainer Configuration

**File**: `.devcontainer/devcontainer.json`

The devcontainer automatically:
- Installs Playwright and Chromium via `postCreateCommand`
- Starts the Playwright MCP server on container start via `postStartCommand`
- Forwards required ports (5173, 9222, 9333)

```json
{
  "forwardPorts": [5173, 9222, 9333],
  "postCreateCommand": "npm install && npx playwright install chromium",
  "postStartCommand": "nohup npx -y @playwright/mcp --host 0.0.0.0 --port 9333 > /tmp/playwright-mcp.log 2>&1 &"
}
```

### 2. Claude Code Configuration

**File**: `.claude/settings.local.json`

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "chrome-devtools-mcp",
        "--",
        "--headless=new",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--disable-software-rasterizer"
      ],
      "env": {
        "PUPPETEER_EXECUTABLE_PATH": "/usr/bin/google-chrome-stable",
        "PUPPETEER_SKIP_CHROMIUM_DOWNLOAD": "true"
      }
    },
    "playwright": {
      "url": "http://localhost:9333/mcp"
    }
  }
}
```

### 3. Gemini CLI Configuration

**File**: `.gemini/settings.json`

Uses the same configuration structure as Claude Code (see above).

## Persistence After Rebuild

To ensure MCP configuration persists after devcontainer restart or rebuild:

1. **Committed Files** (automatically restored):
   - `.devcontainer/devcontainer.json` - Container setup
   - `.claude/settings.local.json` - Claude Code MCP config
   - `.gemini/settings.json` - Gemini CLI MCP config
   - `package.json` - Playwright dependency

2. **Auto-installed on Rebuild**:
   - Chromium browser (via `postCreateCommand`)
   - Playwright MCP server (via npm)
   - Chrome (pre-installed in Dockerfile)

3. **Auto-started on Container Start**:
   - Playwright MCP server on port 9333 (via `postStartCommand`)

## Verifying the Setup

### Check Playwright MCP Server

```bash
# Verify process is running
ps aux | grep playwright

# Test MCP endpoint
curl -s -X POST http://localhost:9333/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0"}},"id":1}'
```

### Check Chrome Installation

```bash
which google-chrome-stable
google-chrome-stable --version
```

## Tool Availability

| Tool | Status | Notes |
|------|--------|-------|
| Playwright MCP | Available | Recommended for all browser automation |
| Chrome DevTools MCP | Available | For debugging and inspection |

## Troubleshooting

### Playwright MCP Not Running

If the server isn't running after container start:

```bash
# Start manually
npx -y @playwright/mcp --host 0.0.0.0 --port 9333 &

# Check logs
cat /tmp/playwright-mcp.log
```

### Chrome DevTools MCP Issues

Ensure environment variables are set:

```bash
export PUPPETEER_EXECUTABLE_PATH="/usr/bin/google-chrome-stable"
export PUPPETEER_SKIP_CHROMIUM_DOWNLOAD="true"
```

### Port Conflicts

Check if ports are in use:

```bash
lsof -i :9333
lsof -i :5173
```
