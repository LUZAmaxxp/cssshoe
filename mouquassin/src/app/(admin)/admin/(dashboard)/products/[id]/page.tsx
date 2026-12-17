"use client";

import { useParams } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";

export default function EditProductPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : undefined;

  if (!id) {
    return (
      <p className="text-sm text-muted-foreground py-16 text-center">
        Missing product id.
      </p>
    );
  }

  return <ProductForm productId={id} />;
}
