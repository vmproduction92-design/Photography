import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).refine((value) => new TextEncoder().encode(value).length <= 72),
});

export const initialAdminSchema = loginSchema.extend({
  password: z.string().min(12).refine((value) => new TextEncoder().encode(value).length <= 72),
});
