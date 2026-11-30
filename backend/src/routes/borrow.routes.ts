import { Router } from "express";
import {
    getBorrow,
    getBorrows,
    postBorrow,
    returnBorrow,
} from "../controllers/borrow.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

export const borrowRouter = Router();

borrowRouter.use(requireAuth, requireRole("ADMIN", "USER"));

borrowRouter.get("/", getBorrows);
borrowRouter.get("/:id", getBorrow);
borrowRouter.post("/", postBorrow);
borrowRouter.patch("/:id/return", returnBorrow);
