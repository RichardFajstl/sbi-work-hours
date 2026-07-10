import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const USERS = [
  { id: "admin", name: "Admin", email: "admin@sbi-ag.ch", password: "admin123", role: "ADMIN" as const, categories: {} },
  {
    id: "antunes",
    name: "Antunes Jose Ricardo",
    email: "antunes@sbi-ag.ch",
    password: "pass123",
    role: "EMPLOYEE" as const,
    categories: {
      "FE, FT, K 8.5 SBI allg.": ["Boltigen", "Food Truck", "Rossiniere", "Weissenbach", "Crans Montana", "Gstaad Retaining Wall", "Gstaad Master Bedroom", "Gstaad Stairs/Outside"],
      "Transport": ["Boltigen", "Rossiniere", "Weissenbach", "Crans Montana"],
      "Construction": ["Gstaad Retaining Wall", "Gstaad Master Bedroom", "Gstaad Stairs/Outside", "Carpet Cleaning"],
    },
  },
  {
    id: "natascia",
    name: "Natascia Gafner Schroten",
    email: "natascia@sbi-ag.ch",
    password: "pass123",
    role: "EMPLOYEE" as const,
    categories: {
      "SBI Rentals Cleaning": ["Boltigen", "Weissenbach", "Zweisimmen Simmengasse", "Feutersoey Diablerets", "Feutersoey Salm", "Saanenm. (Sirasol)"],
      "General Work": ["General"],
    },
  },
  {
    id: "tetiana",
    name: "Tetiana Lovochkina",
    email: "tetiana@sbi-ag.ch",
    password: "pass123",
    role: "EMPLOYEE" as const,
    categories: {
      "Smiling House Cleaning": ["Lambis", "Blancsex", "Ezmina", "Rossi", "Eran", "Saanenm. (Sirasol)", "Notz 5", "Notz", "Sater", "Blue sky", "Wispilenstrasse", "Eric", "Gsteig", "Firas", "Tomer", "Château-d'Oex", "Viktoria Gstaad", "Echart"],
      "Smiling House Ironing": ["Blue Sky", "Ira", "Ezmina", "Rossi", "Irish", "Saanenm. (Sirasol)", "Éric", "Sater", "Saldonelle", "Zeynep", "Frederique", "Eran", "Viktoria", "Firas", "Tomer", "Blue sky", "Blancsex", "Echart"],
      "Smiling House Laundry Machines": ["Tomer", "Blancsex", "Ezmina", "Rossi", "Viktoria", "Saanenm. (Sirasol)", "Saldonelle", "Sater", "R. Jenny", "Blue sky", "Eran", "Eric", "Saldonnelle", "Firas", "Frederique", "Clarissa", "Sirasol", "Echart"],
      "SBI Properties/Project": ["BO", "WE", "ZW", "Gstaad", "FE (Salm)", "FE II"],
    },
  },
];

async function main() {
  const createdUsers: Record<string, string> = {};

  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { name: u.name, email: u.email, passwordHash, role: u.role },
    });
    createdUsers[u.id] = user.id;

    for (const [categoryName, locations] of Object.entries(u.categories)) {
      const category = await prisma.category.upsert({
        where: { name: categoryName },
        update: {},
        create: { name: categoryName },
      });

      await prisma.categoryOnUser.upsert({
        where: { userId_categoryId: { userId: user.id, categoryId: category.id } },
        update: {},
        create: { userId: user.id, categoryId: category.id },
      });

      for (const locName of locations) {
        await prisma.location.upsert({
          where: { categoryId_name: { categoryId: category.id, name: locName } },
          update: {},
          create: { name: locName, categoryId: category.id },
        });
      }
    }
  }

  await prisma.monthlyTarget.upsert({
    where: { userId_year_month: { userId: createdUsers["antunes"], year: 2026, month: 7 } },
    update: {},
    create: { userId: createdUsers["antunes"], year: 2026, month: 7, sollDays: 22, sollHours: 187 },
  });

  console.log("Seed complete. Demo logins:");
  console.log("  admin@sbi-ag.ch / admin123");
  console.log("  antunes@sbi-ag.ch / pass123");
  console.log("  natascia@sbi-ag.ch / pass123");
  console.log("  tetiana@sbi-ag.ch / pass123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
