import { beforeEach, describe, expect, it } from "vitest";
import { useCartStore } from "@/stores/cart";

const item = {
  productId: "p1",
  name: "Shoe",
  price: 100,
  size: "41",
  image: "",
};

describe("cart store", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [] });
  });

  it("ensureItem is idempotent: clicking add twice keeps qty 1", () => {
    useCartStore.getState().ensureItem(item);
    useCartStore.getState().ensureItem(item);
    const { items } = useCartStore.getState();
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(1);
  });

  it("treats different sizes as separate lines", () => {
    useCartStore.getState().ensureItem(item);
    useCartStore.getState().ensureItem({ ...item, size: "42" });
    expect(useCartStore.getState().items).toHaveLength(2);
  });

  it("quantity changes go through updateQuantity; <=0 removes the line", () => {
    useCartStore.getState().ensureItem(item);
    useCartStore.getState().updateQuantity("p1", "41", 3);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
    useCartStore.getState().updateQuantity("p1", "41", 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("aggregates totals from quantities", () => {
    useCartStore.getState().ensureItem(item);
    useCartStore.getState().updateQuantity("p1", "41", 2);
    expect(useCartStore.getState().totalItems()).toBe(2);
    expect(useCartStore.getState().totalPrice()).toBe(200);
  });
});
