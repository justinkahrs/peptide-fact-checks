import node from "@astrojs/node";
import {defineConfig} from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://peptidefactchecks.com",
  output: "server",
  adapter: node({
    mode: "standalone",
  }),
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      noExternal: ["@peptidecheck/core"],
    },
  },
});

