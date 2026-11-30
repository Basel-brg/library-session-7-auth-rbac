import "dotenv/config";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("Security Hardening: Ownership, CORS, Cookies, Helmet & Rate Limiting", () => {
    let adminToken = "";
    let userAToken = "";
    let userBToken = "";
    let tempBookId = "";
    const userBEmail = `userb-${Date.now()}@library.local`;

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
            .send({ name: "User B", email: userBEmail, password: "Password123!" });
        expect(userBReg.status).toBe(201);
        userBToken = userBReg.body.accessToken;

        const bookRes = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                title: "Security Engineering Book",
                author: "Ross Anderson",
                genre: "Security",
                available: true,
            });
        expect(bookRes.status).toBe(201);
        tempBookId = bookRes.body.book.id;
    });

    afterEach(() => {
        delete process.env.ENABLE_RATE_LIMIT_IN_TEST;
    });

    afterAll(async () => {
        if (tempBookId) {
            await prisma.book.deleteMany({ where: { id: tempBookId } });
        }
        await prisma.user.deleteMany({ where: { email: userBEmail } });
        await prisma.$disconnect();
    });

    it("sets Helmet security headers and hides x-powered-by", async () => {
        const res = await request(app).get("/health");
        expect(res.status).toBe(200);
        expect(res.headers["x-powered-by"]).toBeUndefined();
        expect(res.headers["x-content-type-options"]).toBe("nosniff");
        expect(res.headers["x-frame-options"]).toBe("SAMEORIGIN");
    });

    it("allows trusted CORS origins and blocks untrusted origins", async () => {
        const allowed = await request(app).get("/health").set("Origin", "http://localhost:3000");
        expect(allowed.status).toBe(200);
        expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
        expect(allowed.headers["access-control-allow-credentials"]).toBe("true");

        const blocked = await request(app).get("/health").set("Origin", "https://evil.example.com");
        expect(blocked.status).toBe(403);
        expect(blocked.body.error).toBe("Origin not allowed by CORS");
    });

    it("sets HttpOnly SameSite refreshToken cookie and supports cookie-based refresh", async () => {
        const loginRes = await request(app)
            .post("/api/auth/login")
            .send({ email: "user@library.local", password: "User123!" });
        expect(loginRes.status).toBe(200);

        const setCookie = loginRes.headers["set-cookie"];
        expect(Array.isArray(setCookie)).toBe(true);
        const cookieStr = (setCookie as unknown as string[])[0];
        expect(cookieStr).toContain("refreshToken=");
        expect(cookieStr).toContain("HttpOnly");
        expect(cookieStr).toContain("SameSite=Lax");

        // Refresh using the HttpOnly cookie without sending a body
        const refreshRes = await request(app)
            .post("/api/auth/refresh")
            .set("Cookie", cookieStr);
        expect(refreshRes.status).toBe(200);
        expect(refreshRes.body.accessToken).toBeTypeOf("string");
    });

    it("enforces Resource Ownership on borrow records (USER restricted to own, ADMIN sees all)", async () => {
        // USER A borrows the book
        const borrowRes = await request(app)
            .post("/api/borrows")
            .set("Authorization", `Bearer ${userAToken}`)
            .send({ bookId: tempBookId });
        expect(borrowRes.status).toBe(201);
        const borrowId = borrowRes.body.borrow.id as string;

        // USER B cannot see USER A's borrow in list
        const userBList = await request(app)
            .get("/api/borrows")
            .set("Authorization", `Bearer ${userBToken}`);
        expect(userBList.status).toBe(200);
        expect(userBList.body.borrows.some((b: { id: string }) => b.id === borrowId)).toBe(false);

        // USER B cannot view or return USER A's borrow record (403)
        const userBGet = await request(app)
            .get(`/api/borrows/${borrowId}`)
            .set("Authorization", `Bearer ${userBToken}`);
        expect(userBGet.status).toBe(403);

        const userBReturn = await request(app)
            .patch(`/api/borrows/${borrowId}/return`)
            .set("Authorization", `Bearer ${userBToken}`);
        expect(userBReturn.status).toBe(403);

        // ADMIN can see USER A's borrow record
        const adminList = await request(app)
            .get("/api/borrows")
            .set("Authorization", `Bearer ${adminToken}`);
        expect(adminList.status).toBe(200);
        expect(adminList.body.borrows.some((b: { id: string }) => b.id === borrowId)).toBe(true);

        // USER A returns their own book
        const returnRes = await request(app)
            .patch(`/api/borrows/${borrowId}/return`)
            .set("Authorization", `Bearer ${userAToken}`);
        expect(returnRes.status).toBe(200);
        expect(returnRes.body.borrow.status).toBe("RETURNED");
    });

    it("enforces login-specific rate limiting (429 after 5 attempts)", async () => {
        process.env.ENABLE_RATE_LIMIT_IN_TEST = "true";

        for (let i = 0; i < 5; i++) {
            const res = await request(app)
                .post("/api/auth/login")
                .send({ email: "user@library.local", password: "WrongPassword" });
            expect(res.status).toBe(401);
        }

        const limited = await request(app)
            .post("/api/auth/login")
            .send({ email: "user@library.local", password: "WrongPassword" });
        expect(limited.status).toBe(429);
    });
});
