import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    // three tek başına 500 kB'ı geçiyor; ilk açılış bütçesi 10 MB.
    chunkSizeWarningLimit: 1000,
    rolldownOptions: { input: ["index.html", "kadro.html"] },
  },
});
