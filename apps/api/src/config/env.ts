import "dotenv/config";
import { z } from "zod";
const schema = z.object({ NODE_ENV: z.enum(["development", "test", "production"]).default("development"), API_PORT: z.coerce.number().int().min(1).max(65535).default(4200), WEB_ORIGIN: z.string().url().default("http://localhost:5175"), MONGODB_URI: z.string().min(1, "MONGODB_URI is required"), JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must contain at least 32 characters"), LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info") });
const parsed = schema.safeParse(process.env);
if (!parsed.success) throw new Error("Invalid environment configuration: " + parsed.error.message);
export const env = parsed.data;