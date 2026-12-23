import { NextResponse } from "next/server";
import { getMediaBucket } from "@/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key } = await context.params;
    const objectKey = key.join("/");
    if (!objectKey || objectKey.includes("..")) {
      return NextResponse.json({ error: "Invalid key" }, { status: 400 });
    }

    const bucket = await getMediaBucket();
    const object = await bucket.get(objectKey);

    if (!object) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const headers = new Headers();
    headers.set(
      "Content-Type",
      object.httpMetadata?.contentType || "application/octet-stream"
    );
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    if (object.httpEtag) {
      headers.set("ETag", object.httpEtag);
    }

    return new Response(object.body as unknown as BodyInit, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("GET /api/media error:", error);
    return NextResponse.json(
      { error: "Không thể tải hình ảnh." },
      { status: 500 }
    );
  }
}
