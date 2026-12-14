import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2).max(60),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(100).refine((value) => new TextEncoder().encode(value).length <= 72, {
  message: "Password must not exceed 72 UTF-8 bytes",
}),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(100),
});

export const createLinkSchema = z.object({
  originalUrl: z.string().trim().url().max(2048),
  title: z.string().trim().max(200).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  collectionId: z.string().max(64).optional().nullable(),
  tags: z.array(z.string().min(1).max(40)).max(10).optional().default([]),
  isFavorite: z.boolean().optional().default(false),
});

export const updateLinkSchema = createLinkSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const collectionSchema = z.object({
  name: z.string().min(1).max(60),
  description: z.string().max(300).optional().nullable(),
  color: z.string().max(20).optional().nullable(),
});
