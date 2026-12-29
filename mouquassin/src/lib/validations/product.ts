import { z } from "zod";
import { craftBaseSchema } from "@/lib/product-craft";

/** Sizes become Mongo paths (`stock.<size>`) — no dots or dollar signs. */
const safeSize = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[^.$]+$/, "Size cannot contain '.' or '$'");

const colorVariantSchema = z.object({
  name: z.string().min(1, "Color name is required"),
  hex: z.string().default("#000000"),
  images: z.array(z.string()).default([]),
  sizes: z.array(safeSize).default([]),
});

export const productSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().min(1, "Description is required").max(2000),
  price: z.number().positive("Price must be positive"),
  coverImage: z.string().optional(),
  images: z.array(z.string()).default([]),
  sizes: z.array(safeSize).default([]),
  colors: z.array(colorVariantSchema).default([]),
  category: z.string().min(1, "Category is required"),
  isArchived: z.boolean().default(false),
  featuredOnHome: z.boolean().optional(),
  stock: z.record(safeSize, z.number().int().min(0)).optional(),
  craftBase: craftBaseSchema,
});

export type ProductInput = z.infer<typeof productSchema>;

/** Client-side wizard schema: price stays a string until submit, sizeInput is UI-only. */
export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(200, "Name must be 200 characters or fewer"),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(2000, "Description must be 2000 characters or fewer"),
  category: z.string().trim().min(1, "Category is required"),
  price: z
    .string()
    .trim()
    .refine((v) => Number(v) > 0, { message: "Price must be a positive number" }),
  coverImage: z.string().optional(),
  colors: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Color name is required"),
        hex: z.string(),
        images: z.array(z.string()).min(1, "Add at least one image"),
        sizes: z.array(safeSize),
        sizeInput: z.string(),
      })
    )
    .min(1, "Add at least one color variant"),
  stock: z.record(
    safeSize,
    z
      .number({ message: "Enter a quantity" })
      .int("Use whole numbers only")
      .min(0, "Cannot be negative")
  ),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
