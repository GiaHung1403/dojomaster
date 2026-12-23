import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    MEDIA_BUCKET: R2Bucket;
    AUTH_SECRET?: string;
    NEXT_PUBLIC_APP_URL?: string;
    NEXT_PUBLIC_R2_PUBLIC_URL?: string;
  }
}

export {};
