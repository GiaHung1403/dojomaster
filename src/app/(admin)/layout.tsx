import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth";
import { getDb } from "@/db";
import { bioPages, clubs } from "@/db/schema";
import { AdminShell } from "@/components/layout/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  let bioSlug = "vo-duong";
  let clubName = session.clubName;
  try {
    const db = await getDb();
    const [[bio], [club]] = await Promise.all([
      db
        .select({ slug: bioPages.slug })
        .from(bioPages)
        .where(eq(bioPages.clubId, session.clubId))
        .limit(1),
      db
        .select({ name: clubs.name })
        .from(clubs)
        .where(eq(clubs.id, session.clubId))
        .limit(1),
    ]);
    if (bio?.slug) bioSlug = bio.slug;
    if (club?.name) clubName = club.name;
  } catch {
    // Fallback to session values
  }

  return (
    <AdminShell
      user={{
        fullName: session.fullName,
        email: session.email,
        role: session.role,
        clubId: session.clubId,
        clubName,
      }}
      bioSlug={bioSlug}
    >
      {children}
    </AdminShell>
  );
}
