import "dotenv/config";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { clearCache, getCache, setCache } from "../src/lib/cache.js";
import { prisma } from "../src/lib/prisma.js";

describe("In-Memory Caching (node-cache): Cache-Aside, Invalidation, TTL & Isolation", () => {
    let adminToken = "";
    let userAToken = "";
    let userBToken = "";
    let tempBookId = "";
    const userBEmail = `cache-userb-${Date.now()}@library.local`;

    beforeAll(async () => {
        const adminLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "admin@library.local", password: "Admin123!" });
        expect(adminLogin.status).toBe(200);
        adminToken = adminLogin.body.accessToken;

        const userALogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "user@library.local", password: "User123!" });
        expect(userALogin.status).toBe(200);
        userAToken = userALogin.body.accessToken;

        const userBReg = await request(app)
            .post("/api/auth/register")
            .send({ name: "Cache User B", email: userBEmail, password: "Password123!" });
        expect(userBReg.status).toBe(201);
        userBToken = userBReg.body.accessToken;
    });

    beforeEach(() => {
        clearCache();
    });

    afterAll(async () => {
        if (tempBookId) {
            await prisma.book.deleteMany({ where: { id: tempBookId } });
        }
        await prisma.user.deleteMany({ where: { email: userBEmail } });
        await prisma.$disconnect();
    });

    it("serves cache MISS then HIT on GET /api/books and invalidates on write", async () => {
        const missRes = await request(app)
            .get("/api/books")
            .set("Authorization", `Bearer ${userAToken}`);
        expect(missRes.status).toBe(200);
        expect(missRes.headers["x-cache"]).toBe("MISS");

        const hitRes = await request(app)
            .get("/api/books")
            .set("Authorization", `Bearer ${userAToken}`);
        expect(hitRes.status).toBe(200);
        expect(hitRes.headers["x-cache"]).toBe("HIT");

        // Create a book -> must invalidate books cache
        const createRes = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                title: "Caching Patterns",
                author: "Backend Engineer",
                genre: "Architecture",
                available: true,
            });
        expect(createRes.status).toBe(201);
        tempBookId = createRes.body.book.id;

        const freshRes = await request(app)
            .get("/api/books")
            .set("Authorization", `Bearer ${userAToken}`);
        expect(freshRes.status).toBe(200);
        expect(freshRes.headers["x-cache"]).toBe("MISS");
        expect(freshRes.body.books.some((b: { id: string }) => b.id === tempBookId)).toBe(true);
    });

    it("isolates cached borrow lists per user & role (Secure Caching)", async () => {
        const bookRes = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                title: "Isolated Cache Book",
                author: "Author X",
                genre: "Systems",
                available: true,
            });
        expect(bookRes.status).toBe(201);
        const bookId = bookRes.body.book.id as string;

        const borrowRes = await request(app)
            .post("/api/borrows")
            .set("Authorization", `Bearer ${userAToken}`)
            .send({ bookId });
        expect(borrowRes.status).toBe(201);
        const borrowId = borrowRes.body.borrow.id as string;

        // USER A gets MISS then HIT with their borrow
        const userAMiss = await request(app)
            .get("/api/borrows")
            .set("Authorization", `Bearer ${userAToken}`);
        expect(userAMiss.status).toBe(200);
        expect(userAMiss.headers["x-cache"]).toBe("MISS");
        expect(userAMiss.body.borrows.some((b: { id: string }) => b.id === borrowId)).toBe(true);

        const userAHit = await request(app)
            .get("/api/borrows")
            .set("Authorization", `Bearer ${userAToken}`);
        expect(userAHit.headers["x-cache"]).toBe("HIT");

        // USER B must NOT receive USER A's cached list
        const userBMiss = await request(app)
            .get("/api/borrows")
            .set("Authorization", `Bearer ${userBToken}`);
        expect(userBMiss.status).toBe(200);
        expect(userBMiss.headers["x-cache"]).toBe("MISS");
        expect(userBMiss.body.borrows.some((b: { id: string }) => b.id === borrowId)).toBe(false);

        // ADMIN gets their own scoped cache key and sees USER A's borrow
        const adminMiss = await request(app)
            .get("/api/borrows")
            .set("Authorization", `Bearer ${adminToken}`);
        expect(adminMiss.status).toBe(200);
        expect(adminMiss.headers["x-cache"]).toBe("MISS");
        expect(adminMiss.body.borrows.some((b: { id: string }) => b.id === borrowId)).toBe(true);

        // Cleanup
        await prisma.book.deleteMany({ where: { id: bookId } });
    });

    it("expires cached entries after TTL", async () => {
        setCache("test:ttl-key", { ok: true }, 1);
        expect(getCache("test:ttl-key")).toEqual({ ok: true });

        await new Promise((resolve) => setTimeout(resolve, 1100));
        expect(getCache("test:ttl-key")).toBeUndefined();
    });
});
