import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tailwindcss(),
    tanstackStart({
      importProtection: {
        enabled: true,
        behavior: "error",
        include: ["src/**", "**/packages/*/src/**"],
        client: {
          specifiers: [/^@fabula\/(api|auth|db|env)(?:\/|$)/],
          files: ["**/packages/{api,auth,db,env}/src/**"],
        },
      },
    }),
    nitro({
      preset: "node-server",
      plugins: [fileURLToPath(import.meta.resolve("@fabula/api/startup"))],
    }),
    react(),
  ],
});
