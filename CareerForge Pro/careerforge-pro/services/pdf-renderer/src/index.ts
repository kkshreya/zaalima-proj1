import Fastify from "fastify";
import { z } from "zod";
import { enqueuePdfJob, pdfQueueEvents, startPdfWorker } from "./queue.js";
import { renderPdfBuffer } from "./render.js";

const app = Fastify({ logger: true });

app.get("/health", async () => ({ ok: true }));

const RenderBodySchema = z.object({
  html: z.string().min(1),
  css: z.string().default(""),
  filename: z.string().min(1),
  // Optional for "PDF buffer" mode; required for queue→S3 mode.
  userId: z.string().min(1).optional(),
  resumeId: z.string().min(1).optional(),
});

app.post("/render", async (req, reply) => {
  const parsed = RenderBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: parsed.error.flatten() });
  }

  const accept = String(req.headers.accept ?? "");
  const wantsPdf = accept.includes("application/pdf");

  // Spec requirement: return the PDF buffer as application/pdf.
  // We support this via content negotiation: if the caller requests application/pdf,
  // we render immediately and return the PDF bytes.
  if (wantsPdf) {
    const pdf = await renderPdfBuffer(parsed.data.html, parsed.data.css);
    reply.header("content-type", "application/pdf");
    reply.header(
      "content-disposition",
      `attachment; filename="${parsed.data.filename.replaceAll('"', "")}"`,
    );
    return reply.send(pdf);
  }

  // Queue mode (BullMQ → S3 → presigned URL)
  if (!parsed.data.userId || !parsed.data.resumeId) {
    return reply.status(400).send({
      error: {
        message: "userId and resumeId are required unless requesting application/pdf",
      },
    });
  }

  const job = await enqueuePdfJob({
    html: parsed.data.html,
    css: parsed.data.css,
    filename: parsed.data.filename,
    userId: parsed.data.userId,
    resumeId: parsed.data.resumeId,
  });

  // Wait until the worker finishes and returns the presigned URL.
  const result = await job.waitUntilFinished(pdfQueueEvents);
  return reply.send({ jobId: job.id, pdfUrl: result.pdfUrl, s3Key: result.s3Key });
});

async function main() {
  // Start worker in the same process for Week 3 simplicity.
  // In production, run API and worker separately (separate replicas).
  startPdfWorker();

  const port = Number(process.env.PORT ?? 3001);
  await app.listen({ port, host: "0.0.0.0" });
}

main().catch((err) => {
  app.log.error(err);
  process.exit(1);
});

