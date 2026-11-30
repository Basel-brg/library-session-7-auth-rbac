# Session 7 — Secure Your Library API (JWT + Refresh Tokens + RBAC + Security Hardening)

Extended the Session 6 **Library Book Management API** (Express 5 + TypeScript + Zod + Prisma 7 + PostgreSQL) with **User Authentication**, **Password Hashing**, **JWT Access & Refresh Tokens**, **Role-Based Access Control (RBAC)**, **Resource Ownership**, **CORS & HttpOnly Cookie Security**, **Helmet Security Headers**, and **Rate Limiting**.

## Setup & Commands (`library-session-7/backend`)

```bash
cd backend
npm install
npx prisma migrate dev    # Apply User, RefreshToken, Role, Book, BorrowRecord migrations
npx prisma generate       # Generate Prisma Client
npm run db:seed           # Seed ADMIN (admin@library.local / Admin123!) & USER (user@library.local / User123!)
npm run typecheck         # Type-check strict TypeScript
npm run build             # Compile src/ to dist/
npm test                  # Run Vitest + Supertest auth, RBAC & security suite
npm run dev               # Start API server
```

## Security Mechanisms Implemented
1. **Role-Based Access Control (`USER` & `ADMIN`)**: `requireAuth` + `requireRole` protect `/api/books` and `/api/borrows`.
2. **Resource Ownership (`/api/borrows`)**: `USER` can only list, view, and return their own borrow records (`403` on others); `ADMIN` can view and manage all borrow records.
3. **CORS & Cookie Security**: Strict `CORS_ORIGINS` allowlist with `credentials: true` (`403` on untrusted origins), and `refreshToken` stored in an `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookie via `cookie-parser`.
4. **Security Headers (Helmet)**: `helmet()` + `app.disable("x-powered-by")`.
5. **Rate Limiting**: General `apiRateLimiter` (100 req / 15 min on `/api`) + strict `loginRateLimiter` (5 req / 15 min on `POST /api/auth/login`).
6. **Security Verification**: Automated Vitest suite (`tests/auth-and-rbac.test.ts` + `tests/security.test.ts`) and Postman collection.

## Authentication Endpoints

| Method | Endpoint | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` (bcrypt hashed password) | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Public (Rate-limited 5/15m) | Authenticate & issue access + refresh tokens + HttpOnly cookie | `200`, `400`, `401`, `429` |
| `POST` | `/api/auth/refresh` | Public (Cookie or Body) | Rotate refresh token & issue new token pair | `200`, `400`, `401` |
| `POST` | `/api/auth/logout` | Public (Cookie or Body) | Revoke refresh token & clear cookie | `200`, `400` |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated user profile | `200`, `401` |

## Books & Borrows Endpoints

| Action | Method & Path | `ADMIN` | `USER` | `Guest` |
| --- | --- | --- | --- | --- |
| View Books | `GET /api/books` | Allowed (`200`) | Allowed (`200`) | Denied (`401`) |
| View Book Details | `GET /api/books/:id` | Allowed (`200`) | Allowed (`200`) | Denied (`401`) |
| Add Book | `POST /api/books` | Allowed (`201`) | Forbidden (`403`) | Denied (`401`) |
| Update Book | `PATCH /api/books/:id` | Allowed (`200`) | Forbidden (`403`) | Denied (`401`) |
| Delete Book | `DELETE /api/books/:id` | Allowed (`200`) | Forbidden (`403`) | Denied (`401`) |
| Borrow Book | `POST /api/borrows` | Allowed (`201`) | Allowed (`201`) | Denied (`401`) |
| List Borrows | `GET /api/borrows` | All records (`200`) | Own records only (`200`) | Denied (`401`) |
| Get / Return Borrow | `GET / PATCH /api/borrows/:id(/return)` | All records (`200`) | Own only (`200`, else `403`) | Denied (`401`) |

## Postman Collection
Import [`./backend/postman/library-session-7.postman_collection.json`](./backend/postman/library-session-7.postman_collection.json) into Postman. Includes automated tests for Helmet headers, CORS blocking, HttpOnly cookies, RBAC, and Resource Ownership.
