"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react";
import { LoadingBlock, ErrorBlock } from "@/components/admin/AdminStates";
import { Card } from "@/components/admin/ui/Card";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Toast, useToast } from "@/components/admin/ui/Toast";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { staggerDelay } from "@/components/admin/animation";
import { useRubberBandX } from "@/hooks/useRubberBandX";

interface Product {
  _id: string;
  name: string;
  price: number;
  category: string;
  isArchived: boolean;
  featuredOnHome?: boolean;
  viewCount: number;
  likeCount: number;
  coverImage?: string;
  images: string[];
}

async function fetchProductsData(): Promise<Product[]> {
  const res = await fetch("/api/products?limit=100&includeArchived=1", { credentials: "include" });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data.products)) throw new Error("Invalid payload");
  return data.products;
}

export default function ProductsListPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { toast, show, close, pause, resume } = useToast();
  const tableRef = useRubberBandX<HTMLDivElement>();

  const reloadProducts = () => {
    setLoading(true);
    setError(null);
    fetchProductsData()
      .then(setProducts)
      .catch(() => setError("Failed to load products"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetchProductsData()
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch(() => {
        if (active) setError("Failed to load products");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const confirmDeleteProduct = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setBusyId(deleteTarget._id);
    setActionError(null);
    try {
      const res = await fetch(`/api/products/${deleteTarget._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setProducts((current) => current.filter((product) => product._id !== deleteTarget._id));
      show("Product deleted");
      setDeleteTarget(null);
    } catch {
      setActionError("Failed to delete product. Please try again.");
    } finally {
      setDeleting(false);
      setBusyId(null);
    }
  };

  const toggleFeatured = async (id: string, featuredOnHome: boolean) => {
    if (busyId) return;
    setBusyId(id);
    setActionError(null);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featuredOnHome: !featuredOnHome }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setProducts((current) =>
        current.map((product) =>
          product._id === id ? { ...product, featuredOnHome: !featuredOnHome } : { ...product, featuredOnHome: featuredOnHome ? product.featuredOnHome : false }
        )
      );
      show(!featuredOnHome ? "Featured on home page" : "Removed from home page");
    } catch {
      setActionError("Failed to update product. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleArchive = async (id: string, isArchived: boolean, showUndo = true) => {
    if (busyId) return;
    setBusyId(id);
    setActionError(null);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived: !isArchived }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setProducts((current) =>
        current.map((product) =>
          product._id === id ? { ...product, isArchived: !isArchived } : product
        )
      );
      if (showUndo) {
        show(isArchived ? "Product restored" : "Product archived", {
          undoLabel: "Undo",
          onUndo: () => void toggleArchive(id, !isArchived, false),
        });
      }
      // Secondary action: brass wash marks the row that just changed.
      setFlashId(id);
      window.setTimeout(() => setFlashId(null), 700);
    } catch {
      setActionError("Failed to update product. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingBlock label="Loading products..." />;
  if (error) return <ErrorBlock message={error} onRetry={reloadProducts} />;

  const featureButton = (product: Product) => (
    <button
      type="button"
      aria-label={`${product.featuredOnHome ? "Unfeature" : "Feature on home page"} ${product.name}`}
      onClick={() => void toggleFeatured(product._id, !!product.featuredOnHome)}
      disabled={busyId === product._id}
      className={`press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full disabled:opacity-50 ${product.featuredOnHome ? 'text-[#7a5a1a] bg-[#f6f0e0]' : 'text-admin-muted hover:bg-muted hover:text-charcoal'}`}
      title="Featured on the home page"
    >
      <span aria-hidden="true" style={{fontSize:16,lineHeight:1}}>{product.featuredOnHome ? '★' : '☆'}</span>
    </button>
  );

  const archiveButton = (product: Product) => (
    <button
      type="button"
      aria-label={`${product.isArchived ? "Restore" : "Archive"} ${product.name}`}
      onClick={() => void toggleArchive(product._id, product.isArchived)}
      disabled={busyId === product._id}
      className="press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-admin-muted hover:bg-muted hover:text-charcoal disabled:opacity-50"
    >
      {product.isArchived ? (
        <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Archive className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );

  const deleteButton = (product: Product) => (
    <button
      type="button"
      aria-label={`Delete ${product.name}`}
      onClick={() => setDeleteTarget(product)}
      disabled={busyId === product._id}
      className="press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-admin-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
    </button>
  );

  const editLink = (product: Product) => (
    <Link
      href={`/admin/products/${product._id}`}
      aria-label={`Edit ${product.name}`}
      className="press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-admin-muted hover:bg-muted hover:text-charcoal"
    >
      <Pencil className="h-4 w-4" aria-hidden="true" />
    </Link>
  );

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products total`}
        action={
          <Link
            href="/admin/products/new"
            className="press inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-burgundy px-5 py-2.5 text-sm text-cream hover:bg-charcoal"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add product
          </Link>
        }
      />

      {actionError && (
        <div
          className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-burgundy/10 px-4 py-3 text-sm text-burgundy"
          role="alert"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {products.length === 0 ? (
        <Card className="admin-rise p-8 text-center text-sm text-admin-muted">No products yet</Card>
      ) : (
        <>
          <div ref={tableRef} className="rb-x hidden overflow-x-auto md:block">
            <Card className="w-max min-w-full p-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {["Product", "Category", "Price", "Views", "Likes", "Status", "Actions"].map(
                      (heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="px-4 py-3 text-start text-xs text-admin-muted"
                        >
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {products.map((product, index) => (
                    <tr
                      key={product._id}
                      className="admin-rise border-b border-border/50 transition-colors last:border-0 hover:bg-muted/20"
                      style={{
                        ...staggerDelay(index),
                        transition: "background-color 0.5s cubic-bezier(0.25,0.1,0.25,1)",
                        backgroundColor:
                          flashId === product._id ? "rgba(201,168,118,0.35)" : undefined,
                      }}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                              <Image
                                src={product.images[0]}
                                alt={product.name}
                                fill
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted font-heading text-admin-muted">
                              M
                            </div>
                          )}
                          <span className="max-w-[200px] truncate text-sm font-medium">
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-admin-muted">{product.category}</td>
                      <td className="px-4 py-3 text-sm font-medium">{product.price} DH</td>
                      <td className="px-4 py-3 text-sm text-admin-muted">{product.viewCount}</td>
                      <td className="px-4 py-3 text-sm text-admin-muted">{product.likeCount}</td>
                      <td className="px-4 py-3">
                        <ProductStatus archived={product.isArchived} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {editLink(product)}
                          {archiveButton(product)}
                          {deleteButton(product)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          <div className="space-y-3 md:hidden">
            {products.map((product, index) => (
              <Card
                key={product._id}
                className="admin-rise p-4"
                style={{
                  ...staggerDelay(index),
                  transition: "background-color 0.5s cubic-bezier(0.25,0.1,0.25,1)",
                  backgroundColor: flashId === product._id ? "rgba(201,168,118,0.35)" : undefined,
                }}
              >
                <div className="flex gap-3">
                  {product.images?.[0] ? (
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                      <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-muted font-heading text-admin-muted">
                      M
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className="text-xs text-admin-muted">{product.category}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-sm font-medium">{product.price} DH</span>
                      <ProductStatus archived={product.isArchived} />
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3">
                  <div className="flex gap-4 text-xs text-admin-muted">
                    <span>{product.viewCount} views</span>
                    <span>{product.likeCount} likes</span>
                  </div>
                  <div className="flex gap-1">
                    {editLink(product)}
                    {archiveButton(product)}
                    {deleteButton(product)}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete product"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" permanently. This cannot be undone.`
            : undefined
        }
        confirmLabel="Delete product"
        cancelLabel="Cancel"
        busyLabel="Deleting..."
        tone="danger"
        busy={deleting}
        onConfirm={() => void confirmDeleteProduct()}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
      <Toast toast={toast} onClose={close} onPause={pause} onResume={resume} />
    </div>
  );
}

const productStatusStyles: Record<string, { bg: string; text: string }> = {
  active: { bg: "rgba(13,12,10,0.06)", text: "#0d0c0a" },
  archived: { bg: "rgba(201,168,118,0.20)", text: "#7d6238" },
};

function ProductStatus({ archived }: { archived: boolean }) {
  const style = productStatusStyles[archived ? "archived" : "active"];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
      style={{ color: style.text, backgroundColor: style.bg }}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${archived ? "bg-brass" : "bg-charcoal"}`}
        aria-hidden="true"
      />
      {archived ? "Archived" : "Active"}
    </span>
  );
}
