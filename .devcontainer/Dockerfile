# Base Image: Node 20 on Debian 12 (Bookworm) Slim
FROM node:20-bookworm-slim

# Suppress interactive prompts during package installation
ENV DEBIAN_FRONTEND=noninteractive

# ---------------------------------------------------------------------------
# PHASE 1: System Dependency Provisioning
# We install all required libraries for Chrome, Git, and process management.
# 'procps' is added to allow the user to see running processes (useful for debugging zombies).
# 'dumb-init' is recommended to handle signal propagation to Chrome processes.
# ---------------------------------------------------------------------------
RUN apt-get update && apt-get install -y --no-install-recommends \
    wget \
    gnupg \
    ca-certificates \
    curl \
    git \
    ssh \
    procps \
    libxss1 \
    libappindicator1 \
    libgconf-2-4 \
    fonts-liberation \
    libasound2 \
    libnspr4 \
    libnss3 \
    libx11-xcb1 \
    libxtst6 \
    lsb-release \
    xdg-utils \
    libgbm1 \
    libatk-bridge2.0-0 \
    libgtk-3-0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libu2f-udev \
    libvulkan1 \
    fonts-ipafont-gothic \
    fonts-wqy-zenhei \
    fonts-thai-tlwg \
    fonts-kacst \
    fonts-freefont-ttf \
    libdrm2 \
    libxcb-dri3-0 \
    libxcursor1 \
    libdbus-1-3 \
    && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------------------
# PHASE 2: Google Chrome Installation
# We add the official Google Linux signing key and repository.
# ---------------------------------------------------------------------------
RUN wget -q -O - https://dl-ssl.google.com/linux/linux_signing_key.pub | gpg --dearmor > /etc/apt/trusted.gpg.d/google.gpg \
    && echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google.list \
    && apt-get update \
    && apt-get install -y google-chrome-stable --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# 3. Install Global Packages (as root)
# Pre-installing gemini-cli here saves time and avoids permission issues during build
RUN npm install -g typescript vite tsx @google/gemini-cli

# ---------------------------------------------------------------------------
# PHASE 3: Environment Configuration
# We explicitly tell Puppeteer (used by MCP) to skip downloading Chromium
# and point it to the executable we just installed.
# ---------------------------------------------------------------------------
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable

# ---------------------------------------------------------------------------
# PHASE 4: User Configuration
# We revert to the non-root 'node' user for security best practices.
# ---------------------------------------------------------------------------
USER node
WORKDIR /workspace
