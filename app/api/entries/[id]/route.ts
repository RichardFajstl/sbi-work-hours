import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

// Admins can edit/delete any entry. Employees can only edit/delete their own
// (self-service fix for a mistake) — never someone else's.
async function canModify(session: { userId: string; role: string } | null, entryId: string) {
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  const entry = await prisma.timeEntry.findUnique({ where: { id: entryId }, select: { userId: true } });
  return !!entry && entry.userId === session.userId;
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getSession();
  if (!(await canModify(session, params.id))) {
    return NextResponse.json({ error: "You can only edit your own entries." }, { status: 403 });
  }

  const { hours } = await req.json();
  if (hours === undefined || hours < 0 || hours > 24) {
    return NextResponse.json({ error: "Hours must be between 0 and 24." }, { status: 400 });
  }

  await prisma.timeEntry.update({ where: { id: params.id }, data: { hours } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = getSession();
  if (!(await canModify(session, params.id))) {
    return NextResponse.json({ error: "You can only delete your own entries." }, { status: 403 });
  }

  await prisma.timeEntry.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}