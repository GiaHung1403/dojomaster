import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getCloudflareEnv, getDb, getPublicMediaUrl } from "@/db";
import { bioGallery, bioPages } from "@/db/schema";
import { getServerSession } from "@/lib/auth";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const formData = await request.formData();
    const uploadType = (formData.get("type") as string) || "gallery";
    const caption = (formData.get("caption") as string)?.trim() || "";

    const files = formData
      .getAll("file")
      .concat(formData.getAll("files"))
      .filter((item): item is File => item instanceof File && item.size > 0);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng chọn ít nhất một tệp hình ảnh." },
        { status: 400 }
      );
    }

    const env = await getCloudflareEnv();
    const db = await getDb();
    const [page] = await db
      .select()
      .from(bioPages)
      .where(eq(bioPages.clubId, session.clubId))
      .limit(1);

    if (!page) {
      return NextResponse.json(
        { error: "Chưa khởi tạo Trang Bio cho CLB này." },
        { status: 404 }
      );
    }

    const uploadedItems = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `Định dạng ảnh không được hỗ trợ: ${file.name}` },
          { status: 400 }
        );
      }
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: `Ảnh "${file.name}" vượt quá giới hạn 5MB.` },
          { status: 400 }
        );
      }

      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExt = ext.replace(/[^a-z0-9]/g, "") || "jpg";
      const folder = uploadType === "avatar" ? "avatars" : "bio-gallery";
      const objectKey = `${session.clubId}/${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${safeExt}`;

      const arrayBuffer = await file.arrayBuffer();
      await env.MEDIA_BUCKET.put(objectKey, arrayBuffer, {
        httpMetadata: {
          contentType: file.type,
        },
      });

      const imageUrl = getPublicMediaUrl(objectKey, env);

      if (uploadType === "avatar") {
        await db
          .update(bioPages)
          .set({
            avatarUrl: imageUrl,
            updatedAt: sql`datetime('now')`,
          })
          .where(eq(bioPages.id, page.id));

        return NextResponse.json({
          type: "avatar",
          avatarUrl: imageUrl,
        });
      }

      const existingCount = await db
        .select({ id: bioGallery.id })
        .from(bioGallery)
        .where(eq(bioGallery.bioPageId, page.id));

      const [inserted] = await db
        .insert(bioGallery)
        .values({
          id: `gal_${crypto.randomUUID().slice(0, 8)}`,
          bioPageId: page.id,
          imageUrl,
          caption: caption || file.name.replace(/\.[^/.]+$/, ""),
          sortOrder: existingCount.length,
        })
        .returning();

      uploadedItems.push(inserted);
    }

    return NextResponse.json({ items: uploadedItems }, { status: 201 });
  } catch (error) {
    console.error("POST /api/bio/media error:", error);
    return NextResponse.json(
      { error: "Tải ảnh lên Cloudflare R2 thất bại." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Thiếu mã ảnh cần xóa." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const env = await getCloudflareEnv();

    const [page] = await db
      .select({ id: bioPages.id })
      .from(bioPages)
      .where(eq(bioPages.clubId, session.clubId))
      .limit(1);

    if (!page) {
      return NextResponse.json(
        { error: "Không tìm thấy Trang Bio." },
        { status: 404 }
      );
    }

    const [deleted] = await db
      .delete(bioGallery)
      .where(and(eq(bioGallery.id, id), eq(bioGallery.bioPageId, page.id)))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Không tìm thấy hình ảnh." },
        { status: 404 }
      );
    }

    try {
      const apiPrefix = "/api/media/";
      let key: string | null = null;
      if (deleted.imageUrl.startsWith(apiPrefix)) {
        key = deleted.imageUrl.slice(apiPrefix.length);
      } else if (
        env.NEXT_PUBLIC_R2_PUBLIC_URL &&
        deleted.imageUrl.startsWith(env.NEXT_PUBLIC_R2_PUBLIC_URL)
      ) {
        key = deleted.imageUrl
          .slice(env.NEXT_PUBLIC_R2_PUBLIC_URL.length)
          .replace(/^\//, "");
      }
      if (key) {
        await env.MEDIA_BUCKET.delete(key);
      }
    } catch {
      // Ignore cleanup error
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("DELETE /api/bio/media error:", error);
    return NextResponse.json(
      { error: "Không thể xóa hình ảnh." },
      { status: 500 }
    );
  }
}
