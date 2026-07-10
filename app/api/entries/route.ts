import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

// GET /api/entries            (admin: all entries; employee: only their own)
// GET /api/entries?userId=xyz (admin only: filter by a specific employee)
export async function GET(req: NextRequest) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const url = new URL(req.url);
  const userIdParam = url.searchParams.get("userId");

  const where =
    session.role === "ADMIN"
      ? userIdParam
        ? { userId: userIdParam }
        : {}
      : { userId: session.userId };

  const entries = await prisma.timeEntry.findMany({
    where,
    include: { category: true, location: true, user: true },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(
    entries.map((e) => ({
      id: e.id,
      userId: e.userId,
      userName: e.user.name,
      date: e.date.toISOString().slice(0, 10),
      category: e.category.name,
      location: e.location.name,
      hours: Number(e.hours),
      notes: e.notes,
      dayType: e.dayType,
    }))
  );
}

// POST /api/entries  { date, categoryName, locationName, hours, notes?, dayType? }
export async function POST(req: NextRequest) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await req.json();
  const { date, categoryName, locationName, hours, notes, dayType } = body;

  if (!date || !categoryName || !locationName || hours === undefined) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }
  if (hours < 0 || hours > 24) {
    return NextResponse.json({ error: "Hours must be between 0 and 24." }, { status: 400 });
  }

  const category = await prisma.category.findUnique({ where: { name: categoryName } });
  if (!category) return NextResponse.json({ error: "Unknown category." }, { status: 400 });

  const location = await prisma.location.findFirst({
    where: { name: locationName, categoryId: category.id },
  });
  if (!location) return NextResponse.json({ error: "Unknown location for that category." }, { status: 400 });

  const entry = await prisma.timeEntry.create({
    data: {
      userId: session.userId,
      date: new Date(date),
      categoryId: category.id,
      locationId: location.id,
      hours,
      notes: notes || null,
      dayType: dayType || null,
    },
  });

  return NextResponse.json({ id: entry.id });
}
