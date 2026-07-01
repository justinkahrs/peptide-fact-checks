import {spawn} from "node:child_process";
import {mkdir, writeFile} from "node:fs/promises";
import {join, resolve} from "node:path";
import pg from "pg";
import {z} from "zod";
import {FactCheckVideoSchema} from "./fact-check-video";

export type RenderRequest = {
  contentId?: string | undefined;
  props?: z.infer<typeof FactCheckVideoSchema> | undefined;
};

const outputDir = process.env.RENDER_OUTPUT_DIR ?? resolve(process.cwd(), "renders");
const publicBaseUrl = process.env.RENDER_PUBLIC_BASE_URL ?? "http://localhost:4100/renders";

const databaseUrl = process.env.DATABASE_URL;

const fetchPropsForContent = async (contentId: string): Promise<z.infer<typeof FactCheckVideoSchema>> => {
  if (!databaseUrl) throw new Error("DATABASE_URL is required for contentId renders.");

  const client = new pg.Client({connectionString: databaseUrl});
  await client.connect();
  try {
    const result = await client.query<{
      peptide_name: string;
      claim_text: string;
      evidence_grade: string;
      verdict: string;
      reviewer_notes: string;
      script: string | null;
    }>(
      `
        SELECT
          p.name AS peptide_name,
          c.claim_text,
          c.evidence_grade,
          c.verdict,
          c.reviewer_notes,
          cd.script
        FROM content_drafts cd
        JOIN claims c ON c.id = cd.claim_id
        JOIN peptides p ON p.id = c.peptide_id
        WHERE cd.id = $1
      `,
      [contentId],
    );

    const row = result.rows[0];
    if (!row) throw new Error(`Content draft not found: ${contentId}`);

    return {
      brandName: "Peptide Fact Checks",
      peptideName: row.peptide_name,
      claim: row.claim_text,
      verdict: row.verdict.replaceAll("_", " "),
      grade: row.evidence_grade,
      caveat: row.reviewer_notes ?? "This claim needs cautious interpretation.",
      source: row.evidence_grade === "A" ? "FDA prescribing information" : "Evidence review required",
      cta: "Full evidence card on Peptide Fact Checks",
    };
  } finally {
    await client.end();
  }
};

const run = (command: string, args: string[]) =>
  new Promise<void>((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: resolve(new URL("..", import.meta.url).pathname),
      stdio: "pipe",
      env: process.env,
    });

    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(stderr || `${command} exited with ${code}`));
    });
  });

export const renderFactCheckVideo = async (request: RenderRequest) => {
  await mkdir(outputDir, {recursive: true});
  const props = FactCheckVideoSchema.parse(
    request.props ?? (request.contentId ? await fetchPropsForContent(request.contentId) : undefined),
  );

  const id = request.contentId ?? `manual-${Date.now()}`;
  const safeId = id.replace(/[^a-zA-Z0-9-]/g, "-");
  const propsPath = join(outputDir, `${safeId}.props.json`);
  const outputPath = join(outputDir, `${safeId}.mp4`);

  await writeFile(propsPath, JSON.stringify(props, null, 2));

  if (process.env.RENDER_DRY_RUN === "true") {
    await writeFile(`${outputPath}.json`, JSON.stringify({dryRun: true, props}, null, 2));
    return {
      outputPath: `${outputPath}.json`,
      publicUrl: `${publicBaseUrl}/${safeId}.mp4.json`,
      props,
      dryRun: true,
    };
  }

  await run("npx", [
    "remotion",
    "render",
    "src/index.ts",
    "FactCheckVideo",
    outputPath,
    `--props=${propsPath}`,
    "--overwrite",
    "--codec=h264",
  ]);

  return {
    outputPath,
    publicUrl: `${publicBaseUrl}/${safeId}.mp4`,
    props,
    dryRun: false,
  };
};
