import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/tradesmans-field-calculator/",
  plugins: [react()],
});
