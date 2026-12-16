import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor-ethers",
              test: /node_modules[\\/]ethers/,
            },
            {
              name: "vendor-react",
              test: /node_modules[\\/](react|react-dom)/,
            },
            {
              name: "vendor-ui",
              test: /node_modules[\\/](lucide-react|qrcode\.react)/,
            },
          ],
        },
      },
    },
  },
});
