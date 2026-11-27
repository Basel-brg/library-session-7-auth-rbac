# Session 7 — Secure Your Library API (JWT + Refresh Tokens + RBAC)

Extended the Session 6 **Library Book Management API** (Express 5 + TypeScript + Zod + Prisma 7 + PostgreSQL) with **User Authentication**, **Password Hashing**, **JWT Access & Refresh Tokens (with rotation & revocation)**, and **Role-Based Access Control (RBAC)**.

## Setup & Commands (`library-session-7/backend`)

```bash
cd backend
npm install
npx prisma migrate dev    # Apply User, RefreshToken, Role, Book migrations
npx prisma generate       # Generate Prisma Client
npm run db:seed           # Seed ADMIN (admin@library.local / Admin123!) & USER (user@library.local / User123!)
npm run typecheck         # Type-check strict TypeScript
npm run build             # Compile src/ to dist/
npm test                  # Run Vitest + Supertest auth & RBAC suite
npm run dev               # Start API server
```

## Authentication Endpoints

| Method | Endpoint | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` (bcrypt hashed password) | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Public | Authenticate & issue access + refresh tokens | `200`, `400`, `401` |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh token & issue new token pair | `200`, `400`, `401` |
| `POST` | `/api/auth/logout` | Public | Revoke refresh token | `200`, `400` |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated user profile | `200`, `401` |

## Books Endpoints & RBAC Matrix

| Action | Method & Path | `ADMIN` | `USER` | `Guest` |
| --- | --- | --- | --- | --- |
| View Books | `GET /api/books` | Allowed (`200`) | Allowed (`200`) | Denied (`401`) |
| View Book Details | `GET /api/books/:id` | Allowed (`200`) | Allowed (`200`) | Denied (`401`) |
| Add Book | `POST /api/books` | Allowed (`201`) | Forbidden (`403`) | Denied (`401`) |
| Update Book | `PATCH /api/books/:id` | Allowed (`200`) | Forbidden (`403`) | Denied (`401`) |
| Delete Book | `DELETE /api/books/:id` | Allowed (`200`) | Forbidden (`403`) | Denied (`401`) |

## Postman Collection
Import [`./backend/postman/library-session-7.postman_collection.json`](./backend/postman/library-session-7.postman_collection.json) into Postman. The `Register`, `Login (ADMIN)`, `Login (USER)`, and `Refresh Token` requests automatically save `accessToken` and `refreshToken` into collection variables.

## AI Usage Documentation
- **Tool used**: Antigravity AI coding assistant.
- **How AI was used**:
  - Extended `prisma/schema.prisma` with `Role` (`USER`, `ADMIN`), `User`, and `RefreshToken` models.
  - Implemented `bcryptjs` password hashing, JWT access/refresh token signing and verification, SHA-256 refresh token storage with rotation/revocation, `requireAuth` and `requireRole` middlewares, and protected all `/api/books` endpoints.
  - Wrote Vitest + Supertest integration tests (`tests/auth-and-rbac.test.ts`), Postman collection, and README documentation.
