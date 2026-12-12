import { z } from "zod";

export const signupSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email()
      .max(120)
      .transform((email) => email.toLowerCase()),
    password: z.string().min(8).max(72),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email()
      .max(120)
      .transform((email) => email.toLowerCase()),
    password: z.string().min(1).max(72),
  })
  .strict();
