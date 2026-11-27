import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/", (_request, response) => {
    response.json({ message: "Hello from Books API (Express 5 + TypeScript)!" });
});

healthRouter.get("/health", (_request, response) => {
    response.json({ status: "ok" });
});

healthRouter.get("/status", (_request, response) => {
    response.json({ service: "running" });
});
