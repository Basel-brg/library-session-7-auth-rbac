import { z } from "zod";

export const uploadFileSchema = z.object({
    key: z.string().trim().min(1, "Object key is required"),
    contentType: z.string().trim().min(1).default("text/plain"),
    contentBase64: z.string().min(1, "File content (base64) is required"),
});

export const objectKeyQuerySchema = z.object({
    key: z.string().trim().min(1, "Object key is required"),
});
