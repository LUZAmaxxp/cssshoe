import { z } from "zod";

const safeSize = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[^.$]+$/, "Size cannot contain '.' or '$'");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product id");

export const orderSchema = z.object({
  customerName: z.string().trim().min(1, "Name is required").max(100),
  email: z.preprocess(
    (val) => (val === "" || val === undefined || val === null ? undefined : val),
    z.string().trim().email("Valid email is required").max(254).optional()
  ),
  phone: z.string().trim().min(1, "Phone is required").max(30),
  deliveryLocation: z.object({
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    address: z.string().trim().min(1, "Address is required").max(300),
  }),
  items: z
    .array(
      z.object({
        productId: objectId,
        name: z.string().trim().min(1).max(200),
        price: z.number().positive(),
        qty: z.number().int().positive().max(50),
        size: safeSize.optional(),
      })
    )
    .min(1, "At least one item is required")
    .max(50, "Too many items"),
  totalPrice: z.number().positive(),
});

export type OrderInput = z.infer<typeof orderSchema>;
