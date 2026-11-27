import "dotenv/config";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("Library API Authentication & RBAC", () => {
    let adminAccessToken = "";
    let userAccessToken = "";
    let existingBookId = "";
    let createdBookId = "";
    const testEmail = `member-${Date.now()}@library.local`;

    beforeAll(async () => {
        const books = await prisma.book.findMany({ take: 1 });
        if (books.length === 0) {
            const seeded = await prisma.book.create({
                data: {
                    title: "Clean Code",
                    author: "Robert C. Martin",
                    genre: "Software Engineering",
                    available: true,
                },
            });
            existingBookId = seeded.id;
        } else {
            existingBookId = books[0].id;
        }

        const adminLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "admin@library.local", password: "Admin123!" });
        expect(adminLogin.status).toBe(200);
        adminAccessToken = adminLogin.body.accessToken;

        const userLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "user@library.local", password: "User123!" });
        expect(userLogin.status).toBe(200);
        userAccessToken = userLogin.body.accessToken;
    });

    afterAll(async () => {
        await prisma.user.deleteMany({ where: { email: testEmail } });
        await prisma.$disconnect();
    });

    it("registers a new USER, hashes password, and prevents duplicate email", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Member",
                email: testEmail,
                password: "Password123!",
            });

        expect(res.status).toBe(201);
        expect(res.body.user.email).toBe(testEmail);
        expect(res.body.user.role).toBe("USER");
        expect(res.body.user.passwordHash).toBeUndefined();
        expect(res.body.accessToken).toBeTypeOf("string");
        expect(res.body.refreshToken).toBeTypeOf("string");

        const dup = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test Member",
                email: testEmail,
                password: "Password123!",
            });
        expect(dup.status).toBe(409);
    });

    it("rejects invalid login credentials and returns /api/auth/me for valid token", async () => {
        const badLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "user@library.local", password: "WrongPassword" });
        expect(badLogin.status).toBe(401);

        const meRes = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${userAccessToken}`);
        expect(meRes.status).toBe(200);
        expect(meRes.body.user.email).toBe("user@library.local");
        expect(meRes.body.user.role).toBe("USER");
    });

    it("rotates refresh tokens and revokes them on logout", async () => {
        const loginRes = await request(app)
            .post("/api/auth/login")
            .send({ email: "user@library.local", password: "User123!" });
        const firstRefresh = loginRes.body.refreshToken;

        const refreshRes = await request(app)
            .post("/api/auth/refresh")
            .send({ refreshToken: firstRefresh });
        expect(refreshRes.status).toBe(200);
        expect(refreshRes.body.accessToken).toBeTypeOf("string");
        expect(refreshRes.body.refreshToken).not.toBe(firstRefresh);

        // Old refresh token must be rejected after rotation
        const reuseRes = await request(app)
            .post("/api/auth/refresh")
            .send({ refreshToken: firstRefresh });
        expect(reuseRes.status).toBe(401);

        // Logout revokes the new refresh token
        const logoutRes = await request(app)
            .post("/api/auth/logout")
            .send({ refreshToken: refreshRes.body.refreshToken });
        expect(logoutRes.status).toBe(200);

        const afterLogout = await request(app)
            .post("/api/auth/refresh")
            .send({ refreshToken: refreshRes.body.refreshToken });
        expect(afterLogout.status).toBe(401);
    });

    it("denies Guest (unauthenticated) access to all /api/books endpoints (401)", async () => {
        expect((await request(app).get("/api/books")).status).toBe(401);
        expect((await request(app).get(`/api/books/${existingBookId}`)).status).toBe(401);
        expect(
            (
                await request(app).post("/api/books").send({
                    title: "Guest Book",
                    author: "Anon",
                    genre: "Test",
                })
            ).status
        ).toBe(401);
        expect(
            (await request(app).patch(`/api/books/${existingBookId}`).send({ available: false })).status
        ).toBe(401);
        expect((await request(app).delete(`/api/books/${existingBookId}`)).status).toBe(401);
    });

    it("allows USER to view books (200) but forbids add/update/delete (403)", async () => {
        const listRes = await request(app)
            .get("/api/books")
            .set("Authorization", `Bearer ${userAccessToken}`);
        expect(listRes.status).toBe(200);

        const detailRes = await request(app)
            .get(`/api/books/${existingBookId}`)
            .set("Authorization", `Bearer ${userAccessToken}`);
        expect(detailRes.status).toBe(200);

        const postRes = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${userAccessToken}`)
            .send({ title: "User Book", author: "User", genre: "Test" });
        expect(postRes.status).toBe(403);

        const patchRes = await request(app)
            .patch(`/api/books/${existingBookId}`)
            .set("Authorization", `Bearer ${userAccessToken}`)
            .send({ available: false });
        expect(patchRes.status).toBe(403);

        const delRes = await request(app)
            .delete(`/api/books/${existingBookId}`)
            .set("Authorization", `Bearer ${userAccessToken}`);
        expect(delRes.status).toBe(403);
    });

    it("allows ADMIN to view, create, update, and delete books", async () => {
        const createRes = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${adminAccessToken}`)
            .send({
                title: "Refactoring",
                author: "Martin Fowler",
                genre: "Software Engineering",
                available: true,
            });
        expect(createRes.status).toBe(201);
        createdBookId = createRes.body.book.id;

        const patchRes = await request(app)
            .patch(`/api/books/${createdBookId}`)
            .set("Authorization", `Bearer ${adminAccessToken}`)
            .send({ available: false });
        expect(patchRes.status).toBe(200);
        expect(patchRes.body.book.available).toBe(false);

        const delRes = await request(app)
            .delete(`/api/books/${createdBookId}`)
            .set("Authorization", `Bearer ${adminAccessToken}`);
        expect(delRes.status).toBe(200);
        expect(delRes.body).toEqual({ deleted: true, id: createdBookId });
    });
});
