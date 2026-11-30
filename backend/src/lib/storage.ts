import "dotenv/config";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

export const uploadsStorage = new Files({
    adapter: neon({ bucket: "uploads" }),
});
