import { Queue, Worker, QueueEvents, type JobsOptions } from "bullmq";
import IORedis from "ioredis";
import { z } from "zod";
import { renderPdfBuffer } from "./render.js";
import { uploadPdfToS3AndPresign } from "./s3.js";
import { prisma } from "./prisma.js";

const PdfJobSchema = z.object({
  html: z.string().min(1),
  css: z.string().default(""),
  filename: z.string().min(1),
  userId: z.string().min(1),
  resumeId: z.string().min(1),
});

export type PdfJob = z.infer<typeof PdfJobSchema>;

function redisConnection() {
  const url = process.env.UPSTASH_REDIS_URL;
  if (!url) throw new Error("UPSTASH_REDIS_URL is required for BullMQ");
  return new IORedis(url, { maxRetriesPerRequest: null });
}

export const pdfQueueName = "pdf-jobs";
export const connection = redisConnection();

export const pdfQueue = new Queue<PdfJob>(pdfQueueName, { connection });
export const pdfQueueEvents = new QueueEvents(pdfQueueName, { connection });

export async function enqueuePdfJob(data: PdfJob, opts?: JobsOptions) {
  const job = await pdfQueue.add("render", PdfJobSchema.parse(data), {
    removeOnComplete: 100,
    removeOnFail: 100,
    attempts: 2,
    backoff: { type: "exponential", delay: 500 },
    ...opts,
  });
  return job;
}

export function startPdfWorker() {
  const worker = new Worker<PdfJob>(
    pdfQueueName,
    async (job) => {
      const payload = PdfJobSchema.parse(job.data);

      const pdf = await renderPdfBuffer(payload.html, payload.css);
      const { presignedUrl, s3Key } = await uploadPdfToS3AndPresign({
        pdfBuffer: pdf,
        userId: payload.userId,
        resumeId: payload.resumeId,
      });

      await prisma.resume.update({
        where: { id: payload.resumeId },
        data: {
          latestPdfUrl: presignedUrl,
          pdfGeneratedAt: new Date(),
        },
      });

      return { pdfUrl: presignedUrl, s3Key };
    },
    { connection },
  );

  worker.on("failed", (job, err) => {
    // eslint-disable-next-line no-console
    console.error("PDF job failed", job?.id, err);
  });

  return worker;
}

