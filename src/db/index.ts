import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "./schema";

export type AppDB = DrizzleD1Database<typeof schema>;

export async function getCloudflareEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as CloudflareEnv;
}

export async function getDb(): Promise<AppDB> {
  const env = await getCloudflareEnv();
  return drizzle(env.DB, { schema });
}

export async function getMediaBucket() {
  const env = await getCloudflareEnv();
  return env.MEDIA_BUCKET;
}

export function getPublicMediaUrl(
  key: string,
  env?: Partial<CloudflareEnv>
): string {
  const base = env?.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.NEXT_PUBLIC_R2_PUBLIC_URL;
  if (base && !base.includes("REPLACE_WITH_YOUR_R2_DOMAIN")) {
    return `${base.replace(/\/$/, "")}/${key}`;
  }
  return `/api/media/${key}`;
}
