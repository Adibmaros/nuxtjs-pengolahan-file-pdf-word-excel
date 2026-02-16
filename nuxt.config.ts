// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  build: {
    transpile: ["pdfjs-dist"],
  },
  vite: {
    optimizeDeps: {
      include: ["pdfjs-dist"],
    },
  },
});
