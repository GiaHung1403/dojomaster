import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { bioGallery, bioLinks, bioPages } from "@/db/schema";
import { PublicBioView } from "@/components/qr-bio/PublicBioView";

export const dynamic = "force-dynamic";

async function fetchPublicBio(slug: string) {
  const db = await getDb();
  const [page] = await db
    .select()
    .from(bioPages)
    .where(and(eq(bioPages.slug, slug), eq(bioPages.isPublished, 1)))
    .limit(1);

  if (!page) return null;

  const [links, gallery] = await Promise.all([
    db
      .select()
      .from(bioLinks)
      .where(and(eq(bioLinks.bioPageId, page.id), eq(bioLinks.isActive, 1)))
      .orderBy(asc(bioLinks.sortOrder)),
    db
      .select()
      .from(bioGallery)
      .where(eq(bioGallery.bioPageId, page.id))
      .orderBy(asc(bioGallery.sortOrder)),
  ]);

  return { page, links, gallery };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const data = await fetchPublicBio(slug);
    if (!data) {
      return { title: "Không tìm thấy Trang Bio — DojoMaster" };
    }
    return {
      title: `${data.page.title} — Thông tin & Liên kết`,
      description:
        data.page.subtitle ||
        `Thông tin lịch tập, địa chỉ và liên kết chính thức của ${data.page.title}.`,
    };
  } catch {
    return { title: "DojoMaster Bio Page" };
  }
}

export default async function PublicBioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchPublicBio(slug);

  if (!data) {
    notFound();
  }

  const { page, links, gallery } = data;

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap"
        rel="stylesheet"
      />
      <PublicBioView
        title={page.title}
        subtitle={page.subtitle}
        avatarUrl={page.avatarUrl}
        themeId={page.themeId}
        phoneHotline={page.phoneHotline}
        address={page.address}
        scheduleSummary={page.scheduleSummary}
        links={links.map((l) => ({
          id: l.id,
          label: l.label,
          url: l.url,
          icon: l.icon,
          highlight: l.highlight === 1,
          isActive: l.isActive === 1,
        }))}
        gallery={gallery.map((g) => ({
          id: g.id,
          imageUrl: g.imageUrl,
          caption: g.caption,
        }))}
      />
    </>
  );
}
