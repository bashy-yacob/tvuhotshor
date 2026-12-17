import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().min(1).max(200),
});

export const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/),
  remember: z.literal("on").optional(),
});

export const backupCodeSchema = z.object({
  code: z.string().trim().min(1).max(40),
  remember: z.literal("on").optional(),
});
