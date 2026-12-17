import { z } from "zod";

/**
 * Messages are translation keys (resolved with t() at render time) so the
 * schema stays locale-agnostic.
 */
export const checkoutSchema = z.object({
  name: z.string().trim().min(1, "checkout.errName"),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || z.string().email().safeParse(v).success, {
      message: "checkout.errEmail",
    }),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{6,}$/, "checkout.errPhone"),
  address: z.string().trim().min(5, "checkout.errAddress"),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
