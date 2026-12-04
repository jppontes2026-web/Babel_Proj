import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // Usa Vercel na hospedagem e mantém a configuração padrão do Lovable
  // durante o desenvolvimento e nas prévias.
  ...(process.env["VERCEL"] ? { nitro: { preset: "vercel" } } : {}),

  tanstackStart: {
    server: { entry: "server" },
  },
});