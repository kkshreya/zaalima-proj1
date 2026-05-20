import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const bucket = "careerforge-pdfs";

function s3Client() {
  const region = process.env.AWS_REGION ?? "us-east-1";
  return new S3Client({
    region,
    credentials: process.env.AWS_ACCESS_KEY_ID
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
        }
      : undefined,
  });
}

export async function uploadPdfToS3AndPresign(opts: {
  pdfBuffer: Buffer;
  userId: string;
  resumeId: string;
}) {
  const s3 = s3Client();
  const timestamp = Date.now();
  const s3Key = `resumes/${opts.userId}/${opts.resumeId}/${timestamp}.pdf`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: s3Key,
      Body: opts.pdfBuffer,
      ContentType: "application/pdf",
      ACL: "private",
    }),
  );

  const presignedUrl = await getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: bucket,
      Key: s3Key,
    }),
    { expiresIn: 60 * 60 },
  );

  return { presignedUrl, s3Key };
}

