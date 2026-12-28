import fs from "node:fs";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Bind-mounted source on Docker Desktop (VirtioFS) returns errno -35 when Vite
// prefetches many files at once, and inotify does not see host writes.
const inDocker = fs.existsSync("/.dockerenv");

const svc = (target: string, prefix: string) => ({
  target,
  changeOrigin: true,
  rewrite: (p: string) => p.replace(new RegExp(`^/api/${prefix}`), ""),
});

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    preTransformRequests: !inDocker,
    watch: inDocker ? { usePolling: true, interval: 300 } : undefined,
    proxy: {
      "/api/market-data": svc("http://market-data-service:8001", "market-data"),
      "/api/pricing": svc("http://pricing-service:8002", "pricing"),
      "/api/monitoring": svc("http://monitoring-service:8003", "monitoring"),
      "/api/books": svc("http://books-service:8004", "books"),
      "/api/blotter": svc("http://blotter-service:8006", "blotter"),
      "/api/trade-generation": svc(
        "http://trade-generation-service:8007",
        "trade-generation",
      ),
      "/api/trade-action": svc("http://trade-action-service:8080", "trade-action"),
      "/api/strategy": svc(
        inDocker ? "http://strategy-service:8009" : "http://127.0.0.1:8009",
        "strategy",
      ),
      "/api/risk": svc(
        inDocker ? "http://risk-service:8010" : "http://127.0.0.1:8010",
        "risk",
      ),
      "/api/provider-quotes": svc(
        "http://market-data-service-integration:8005",
        "provider-quotes",
      ),
    },
  },
});
