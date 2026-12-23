import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      id: session.userId,
      clubId: session.clubId,
      clubName: session.clubName,
      email: session.email,
      fullName: session.fullName,
      role: session.role,
    },
  });
}
