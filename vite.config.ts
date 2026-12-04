import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // Usa Vercel na hospedagem e mantém a configuração padrão do Lovable
  // durante o desenvolvimento e nas prévias.
  nitro: process.env.VERCEL
    ? { preset: "vercel" }
    : undefined,

  tanstackStart: {
    server: { entry: "server" },
  },
});