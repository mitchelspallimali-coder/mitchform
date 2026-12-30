import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  optimizeDeps: { include: ["fflate"] },
  server: { host: "127.0.0.1" },
});
