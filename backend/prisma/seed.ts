import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
    const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
    const userPasswordHash = await bcrypt.hash("User123!", 10);

    await prisma.user.upsert({
        where: { email: "admin@library.local" },
        update: { name: "Library Admin", passwordHash: adminPasswordHash, role: "ADMIN" },
        create: {
            name: "Library Admin",
            email: "admin@library.local",
            passwordHash: adminPasswordHash,
            role: "ADMIN",
        },
    });

    await prisma.user.upsert({
        where: { email: "user@library.local" },
        update: { name: "Library Member", passwordHash: userPasswordHash, role: "USER" },
        create: {
            name: "Library Member",
            email: "user@library.local",
            passwordHash: userPasswordHash,
            role: "USER",
        },
    });

    const existingBooks = await prisma.book.count();
    if (existingBooks === 0) {
        await prisma.book.createMany({
            data: [
                {
                    title: "Clean Code",
                    author: "Robert C. Martin",
                    genre: "Software Engineering",
                    available: true,
                },
                {
                    title: "Designing Data-Intensive Applications",
                    author: "Martin Kleppmann",
                    genre: "Distributed Systems",
                    available: true,
                },
            ],
        });
    }

    console.log("Seeded ADMIN (admin@library.local), USER (user@library.local), and initial books.");
}

main()
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
