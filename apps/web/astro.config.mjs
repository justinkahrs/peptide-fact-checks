import node from "@astrojs/node";
import vercel from "@astrojs/vercel";
import {defineConfig} from "astro/config";
import tailwindcss from "@tailwindcss/vite";

const isVercel = process.env.VERCEL === "1" || process.env.VERCEL === "true";
const isStaticSite = process.env.PEPTIDECHECK_STATIC_SITE === "1";

export default defineConfig({
  site: "https://peptidefactchecks.com",
  output: isStaticSite ? "static" : "server",
  adapter: isStaticSite
    ? undefined
    : isVercel
      ? vercel()
      : node({
          mode: "standalone",
        }),
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      noExternal: ["@peptidecheck/core"],
    },
  },
});
