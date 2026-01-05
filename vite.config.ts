import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// [https://vitejs.dev/config/](https://vitejs.dev/config/)
export default defineConfig({
  plugins: [
    react({
      jsxImportSource: "@jsx-runtime",
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@jsx-runtime/jsx-runtime": path.resolve(
        __dirname,
        "./src/jsx-runtime/index.ts"
      ),
      "@jsx-runtime/jsx-dev-runtime": path.resolve(
        __dirname,
        "./src/jsx-runtime/jsx-dev-runtime.ts"
      ),
    },
  },
  server: {
    // Critical for Docker: Listen on all network interfaces
    host: true,
    port: 5173,
    strictPort: true,
    watch: {
      usePolling: true,
    },
  },
});
