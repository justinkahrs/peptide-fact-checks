import "dotenv/config";
import {mkdir, writeFile} from "node:fs/promises";
import {dirname, resolve} from "node:path";
import {buildStaticContentBundle} from "../apps/web/src/lib/static-export";

const outputPath = resolve("apps/web/src/content/public-data.json");
const bundle = await buildStaticContentBundle();
const serialized = `${JSON.stringify(bundle, null, 2)}\n`;

await mkdir(dirname(outputPath), {recursive: true});
await writeFile(outputPath, serialized, "utf8");

console.log(
  `Wrote ${outputPath} with ${bundle.peptides.length} peptides, ${bundle.claims.length} claims, ${bundle.articles.length} articles, and ${bundle.vendors.length} vendors.`,
);
