import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    hmr: false,
    fs: {
      allow: [process.cwd()],
      deny: [
        "**/.env*",
        "**/*.{crt,pem}",
        "**/.git/**",
        "**/*.sqlite*",
        "**/data/**",
        "**/server/**",
        "**/scripts/**",
      ],
    },
  },
  build: { outDir: "dist" },
});
