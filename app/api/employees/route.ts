import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

// GET /api/employees
// Admin: all employees with their categories/locations.
// Employee: only their own record (used to build the time entry form).
export async function GET() {
  const session = getSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const where = session.role === "ADMIN" ? { role: "EMPLOYEE" as const } : { id: session.userId };

  const users = await prisma.user.findMany({
    where,
    include: { categories: { include: { category: { include: { locations: true } } } } },
  });

  return NextResponse.json(
    users.map((u) => ({
      id: u.id,
      name: u.name,
      categories: Object.fromEntries(
        u.categories.map((c) => [c.category.name, c.category.locations.map((l) => l.name)])
      ),
    }))
  );
}

// POST /api/employees  (admin only)
// { name, email, password, categories: { "Category name": ["Location A", "Location B"] } }
// Reuses an existing category by name if one already exists (so multiple
// employees can share e.g. "General Work"), otherwise creates it.
export async function POST(req: NextRequest) {
  const session = getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  const { name, email, password, categories } = await req.json();

  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { name, email: email.toLowerCase(), passwordHash, role: "EMPLOYEE" },
  });

  for (const [categoryName, locations] of Object.entries(categories || {}) as [string, string[]][]) {
    if (!categoryName.trim()) continue;
    const category = await prisma.category.upsert({
      where: { name: categoryName },
      update: {},
      create: { name: categoryName },
    });
    await prisma.categoryOnUser.create({ data: { userId: user.id, categoryId: category.id } });
    for (const locName of locations) {
      if (!locName.trim()) continue;
      await prisma.location.upsert({
        where: { categoryId_name: { categoryId: category.id, name: locName.trim() } },
        update: {},
        create: { name: locName.trim(), categoryId: category.id },
      });
    }
  }

  return NextResponse.json({ id: user.id });
}
