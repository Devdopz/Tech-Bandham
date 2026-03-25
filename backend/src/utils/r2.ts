import { S3Client } from "@aws-sdk/client-s3";

import { getRequiredEnv } from "./env";

export const getR2BucketName = (): string => getRequiredEnv("R2_BUCKET_NAME");

let cachedR2Client: S3Client | null = null;

export const getR2Client = (): S3Client => {
  if (cachedR2Client) {
    return cachedR2Client;
  }

  cachedR2Client = new S3Client({
    region: "auto",
    endpoint: getRequiredEnv("R2_ENDPOINT"),
    forcePathStyle: true,
    credentials: {
      accessKeyId: getRequiredEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: getRequiredEnv("R2_SECRET_ACCESS_KEY"),
    },
  });

  return cachedR2Client;
};
