import { describe, expect, it } from "vitest";
import { orderSchema } from "@/lib/validations/order";
import { productSchema } from "@/lib/validations/product";
import { checkoutSchema } from "@/lib/validations/checkout";

const validOrder = {
  customerName: "Test Buyer",
  phone: "+212600000000",
  deliveryLocation: { lat: 33.57, lng: -7.58, address: "12 Test St, Casablanca" },
  items: [{ productId: "64abc0000000000000000001", name: "Shoe", price: 239, qty: 1 }],
  totalPrice: 239,
};

describe("orderSchema", () => {
  it("accepts a valid order without size (legacy carts)", () => {
    expect(orderSchema.safeParse(validOrder).success).toBe(true);
  });

  it("accepts items with a size", () => {
    const parsed = orderSchema.safeParse({
      ...validOrder,
      items: [{ ...validOrder.items[0], size: "42" }],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.items[0].size).toBe("42");
  });

  it("rejects empty items", () => {
    expect(orderSchema.safeParse({ ...validOrder, items: [] }).success).toBe(false);
  });

  it("rejects non-positive qty or price", () => {
    expect(
      orderSchema.safeParse({
        ...validOrder,
        items: [{ ...validOrder.items[0], qty: 0 }],
      }).success
    ).toBe(false);
    expect(
      orderSchema.safeParse({ ...validOrder, totalPrice: -1 }).success
    ).toBe(false);
  });

  it("requires phone and address", () => {
    expect(orderSchema.safeParse({ ...validOrder, phone: "" }).success).toBe(false);
    expect(
      orderSchema.safeParse({
        ...validOrder,
        deliveryLocation: { ...validOrder.deliveryLocation, address: "" },
      }).success
    ).toBe(false);
  });
});

describe("productSchema", () => {
  const validProduct = {
    name: "Test Shoe",
    description: "A test shoe",
    price: 239,
    category: "Loafers",
    images: ["https://example.com/a.jpg"],
    sizes: ["41", "42"],
    colors: [{ name: "Black", hex: "#000000", images: ["https://example.com/a.jpg"], sizes: ["41"] }],
  };

  it("accepts a valid product", () => {
    expect(productSchema.safeParse(validProduct).success).toBe(true);
  });

  it("accepts per-size stock", () => {
    const parsed = productSchema.safeParse({ ...validProduct, stock: { 41: 3, 42: 0 } });
    expect(parsed.success).toBe(true);
  });

  it("rejects negative or fractional stock", () => {
    expect(productSchema.safeParse({ ...validProduct, stock: { 41: -1 } }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, stock: { 41: 1.5 } }).success).toBe(false);
  });

  it("rejects dotted size keys (they would break Mongo update paths)", () => {
    expect(productSchema.safeParse({ ...validProduct, stock: { "38.5": 1 } }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, sizes: ["38.5"] }).success).toBe(false);
  });

  it("rejects dollar-sign sizes", () => {
    expect(productSchema.safeParse({ ...validProduct, sizes: ["$size"] }).success).toBe(false);
  });

  it("rejects missing name or non-positive price", () => {
    expect(productSchema.safeParse({ ...validProduct, name: "" }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, price: 0 }).success).toBe(false);
  });
});

describe("checkoutSchema", () => {
  const valid = {
    name: "Test Buyer",
    email: "",
    phone: "+212600000000",
    address: "12 Test St, Casablanca",
  };

  it("accepts a valid checkout without email", () => {
    expect(checkoutSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts a valid email", () => {
    expect(checkoutSchema.safeParse({ ...valid, email: "a@b.co" }).success).toBe(true);
  });

  it("rejects malformed email", () => {
    expect(checkoutSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });

  it("rejects bad phone or short address", () => {
    expect(checkoutSchema.safeParse({ ...valid, phone: "abc" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...valid, address: "12" }).success).toBe(false);
  });
});
