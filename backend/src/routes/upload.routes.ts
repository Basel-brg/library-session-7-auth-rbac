import { Router } from "express";
import { HttpError } from "../errors/http-error.js";
import { uploadsStorage } from "../lib/storage.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { objectKeyQuerySchema, uploadFileSchema } from "../schemas/upload.schema.js";

export const uploadRouter = Router();

uploadRouter.use(requireAuth);

uploadRouter.get("/", requireRole("ADMIN", "USER"), async (request, response) => {
    const prefix = typeof request.query.prefix === "string" ? request.query.prefix : undefined;
    const objects = await uploadsStorage.list(prefix ? { prefix } : undefined);
    response.json({ objects });
});

uploadRouter.get("/url", requireRole("ADMIN", "USER"), async (request, response) => {
    const { key } = objectKeyQuerySchema.parse(request.query);
    const exists = await uploadsStorage.exists(key);
    if (!exists) {
        throw new HttpError(404, "Object not found");
    }
    const url = await uploadsStorage.url(key, { expiresIn: 3600 });
    response.json({ key, url });
});

uploadRouter.post("/", requireRole("ADMIN"), async (request, response) => {
    const { key, contentType, contentBase64 } = uploadFileSchema.parse(request.body);
    const buffer = Buffer.from(contentBase64, "base64");
    await uploadsStorage.upload(key, buffer, { contentType });
    const url = await uploadsStorage.url(key, { expiresIn: 3600 });
    response.status(201).json({ key, url });
});

uploadRouter.delete("/", requireRole("ADMIN"), async (request, response) => {
    const { key } = objectKeyQuerySchema.parse(request.query);
    await uploadsStorage.delete(key);
    response.json({ deleted: true, key });
});
