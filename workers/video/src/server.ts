import "dotenv/config";
import express from "express";
import {resolve} from "node:path";
import {z} from "zod";
import {FactCheckVideoSchema} from "./fact-check-video";
import {renderFactCheckVideo} from "./render";

const app = express();
const port = Number(process.env.PORT ?? 4100);
const outputDir = process.env.RENDER_OUTPUT_DIR ?? resolve(process.cwd(), "renders");

app.use(express.json({limit: "1mb"}));
app.use("/renders", express.static(outputDir));

app.get("/health", (_request, response) => {
  response.json({ok: true, service: "peptidecheck-video-worker"});
});

const renderRequestSchema = z.object({
  contentId: z.string().uuid().optional(),
  props: FactCheckVideoSchema.optional(),
});

app.post("/render", async (request, response) => {
  try {
    const body = renderRequestSchema.parse(request.body);
    if (!body.contentId && !body.props) {
      response.status(400).json({ok: false, error: "contentId or props is required"});
      return;
    }

    const result = await renderFactCheckVideo(body);
    response.json({ok: true, ...result});
  } catch (error) {
    console.error(error);
    response.status(500).json({ok: false, error: error instanceof Error ? error.message : String(error)});
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Video worker listening on ${port}`);
});

