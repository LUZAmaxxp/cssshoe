"use client";

import { Fragment, useEffect, useState, useRef } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  CloudUpload,
  X,
  ChevronRight,
  ChevronLeft,
  Check,
  Package,
  Palette,
  Plus,
  Star,
} from "lucide-react";
import { productFormSchema, type ProductFormValues } from "@/lib/validations/product";
import type { Product } from "@/lib/types";
import { ErrorBlock } from "@/components/admin/AdminStates";
import { DEFAULT_DESIGN, toDesign } from "@/lib/craft";
import { craftBaseSchema } from "@/lib/product-craft";

const steps = [
  { label: "Details", description: "Name & description" },
  { label: "Pricing", description: "Price & category" },
  { label: "Colors", description: "Color variants" },
  { label: "Review", description: "Confirm & save" },
];

const stepFields: (keyof ProductFormValues)[][] = [
  ["name", "description", "category"],
  ["price"],
  ["colors"],
  [],
];

const inputClass =
  "w-full border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-focus/40 focus:border-focus transition-colors";

const inputClassInvalid =
  "w-full border border-burgundy rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-focus/40 focus:border-burgundy transition-colors";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs text-burgundy mt-1" role="alert">
      {message}
    </p>
  );
}

interface ProductFormProps {
  /** When set, the form loads this product and PATCHes on submit; otherwise it POSTs a new product. */
  productId?: string;
}

export function ProductForm({ productId }: ProductFormProps) {
  const isEdit = Boolean(productId);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadedProductId, setLoadedProductId] = useState<string | null>(null);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [craftEnabled, setCraftEnabled] = useState(false);
  const [craftModel, setCraftModel] = useState<"derby" | "moccasin">("derby");
  const [craftToe, setCraftToe] = useState<"cap" | "plain">("cap");

  const {
    register,
    control,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      description: "",
      category: "",
      price: "",
      coverImage: "",
      colors: [],
      stock: {},
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "colors",
  });
  const formValues = useWatch({ control });
  const colorsValues = formValues.colors ?? [];
  const stockSizes = [...new Set(colorsValues.flatMap((c) => c.sizes ?? []))];
  const stockErrors = errors.stock as Record<string, { message?: string } | undefined> | undefined;

  const colorsRootError =
    errors.colors && !Array.isArray(errors.colors) ? errors.colors.message : undefined;
  const colorErrors = Array.isArray(errors.colors) ? errors.colors : undefined;

  useEffect(() => {
    if (!productId) return;
    const controller = new AbortController();
    fetch(`/api/products/${productId}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Product | null) => {
        if (controller.signal.aborted) return;
        if (!data) throw new Error("Product not found");
        const colors =
          data.colors && data.colors.length > 0
            ? data.colors.map((c) => ({
                name: c.name,
                hex: c.hex,
                images: c.images,
                sizes: c.sizes,
                sizeInput: "",
              }))
            : [
                {
                  name: "",
                  hex: "#000000",
                  images: data.images || [],
                  sizes: data.sizes || [],
                  sizeInput: "",
                },
              ];
        const cb = (data as Product & { craftBase?: unknown }).craftBase;
        const parsedCb = craftBaseSchema.safeParse(cb);
        if (parsedCb.success && parsedCb.data) {
          setCraftEnabled(true);
          setCraftModel(parsedCb.data.model);
          setCraftToe(parsedCb.data.toe);
        } else {
          setCraftEnabled(false);
          setCraftModel("derby");
          setCraftToe("cap");
        }
        reset({
          name: data.name,
          description: data.description,
          category: data.category,
          price: String(data.price),
          coverImage: data.coverImage || data.images?.[0] || "",
          colors,
          stock: data.stock ?? {},
        });
        setLoadedProductId(productId);
        setLoadError(null);
        setActiveColorIdx(0);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError("Failed to load product");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [productId, reset, loadAttempt]);

  const addColor = () => {
    append({ name: "", hex: "#000000", images: [], sizes: [], sizeInput: "" });
    setActiveColorIdx(fields.length);
  };

  const removeColor = (idx: number) => {
    remove(idx);
    const nextLen = fields.length - 1;
    setActiveColorIdx((prev) => (prev >= nextLen ? Math.max(0, nextLen - 1) : prev));
  };

  const addSizeToColor = (idx: number) => {
    const current = getValues(`colors.${idx}`);
    const s = (current.sizeInput ?? "").trim();
    if (s && !current.sizes.includes(s)) {
      setValue(`colors.${idx}.sizes`, [...current.sizes, s], {
        shouldDirty: true,
      });
      setValue(`colors.${idx}.sizeInput`, "", { shouldDirty: true });
    }
  };

  const removeSizeFromColor = (idx: number, size: string) => {
    const current = getValues(`colors.${idx}`);
    setValue(
      `colors.${idx}.sizes`,
      current.sizes.filter((s) => s !== size),
      { shouldDirty: true }
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const idx = activeColorIdx;
    setUploading(true);
    setError("");

    try {
      const uploaded = [...getValues(`colors.${idx}.images`)];
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append("file", files[i]);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error("Upload failed");

        const data = await res.json();
        uploaded.push(data.url);
      }
      setValue(`colors.${idx}.images`, uploaded, {
        shouldDirty: true,
        shouldValidate: true,
      });
      if (!getValues("coverImage") && uploaded.length > 0) {
        setValue("coverImage", uploaded[0], { shouldDirty: true });
      }
    } catch {
      setError("Failed to upload image");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImageFromColor = (colorIdx: number, imgIdx: number) => {
    const imgs = getValues(`colors.${colorIdx}.images`);
    const removed = imgs[imgIdx];
    const next = imgs.filter((_, i) => i !== imgIdx);
    setValue(`colors.${colorIdx}.images`, next, {
      shouldDirty: true,
      shouldValidate: true,
    });
    const currentCover = getValues("coverImage");
    if (removed && currentCover === removed) {
      const allRemaining = (getValues("colors") || []).flatMap((c, idx) =>
        idx === colorIdx ? next : c.images || []
      );
      setValue("coverImage", allRemaining[0] || "", { shouldDirty: true });
    }
  };

  const handleNext = async () => {
    const fieldsToValidate = stepFields[step];
    if (fieldsToValidate.length === 0) {
      setStep(step + 1);
      return;
    }
    const ok = await trigger(fieldsToValidate);
    if (ok) setStep(step + 1);
  };

  const save = async (values: ProductFormValues) => {
    setSaving(true);
    setError("");

    try {
      const allImages = values.colors.flatMap((c) => c.images);
      const allSizes = [...new Set(values.colors.flatMap((c) => c.sizes))];
      const coverImage =
        values.coverImage && allImages.includes(values.coverImage)
          ? values.coverImage
          : allImages[0] || "";
      const orderedImages = coverImage
        ? [coverImage, ...allImages.filter((img) => img !== coverImage)]
        : allImages;

      // One quantity per current size; unset entries fall back to 10.
      const stock: Record<string, number> = {};
      for (const size of allSizes) {
        const value = values.stock?.[size];
        stock[size] = typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : 10;
      }

      const baseDesign =
        craftModel === "moccasin"
          ? toDesign({ model: "moccasin", toe: craftToe })
          : { ...DEFAULT_DESIGN, toe: craftToe };
      const craftBase = craftEnabled
        ? {
            model: baseDesign.model,
            toe: baseDesign.toe,
            vamp: baseDesign.vamp,
            cap: baseDesign.cap,
            quarter: baseDesign.quarter,
            apron: baseDesign.apron,
            strap: baseDesign.strap,
            thread: baseDesign.thread,
            lace: baseDesign.lace,
            lining: baseDesign.lining,
            edge: baseDesign.edge,
          }
        : null;

      const payload = {
        name: values.name,
        description: values.description,
        price: Number(values.price),
        category: values.category,
        coverImage: coverImage || undefined,
        images: orderedImages,
        sizes: allSizes,
        colors: values.colors.map((c) => ({
          name: c.name,
          hex: c.hex,
          images: c.images,
          sizes: c.sizes,
        })),
        stock,
        craftBase,
      };

      const res = await fetch(isEdit ? `/api/products/${productId}` : "/api/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(
          data.error || (isEdit ? "Failed to update product" : "Failed to create product")
        );
      }

      router.push("/admin/products");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
      setSaving(false);
    }
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < steps.length - 1) {
      void handleNext();
    } else {
      void handleSubmit(save)();
    }
  };

  if (loading || (isEdit && !loadError && loadedProductId !== productId)) {
    return (
      <div className="max-w-2xl mx-auto" role="status" aria-label="Loading product">
        <div className="animate-pulse space-y-5" aria-hidden="true">
          <div className="h-10 w-56 rounded-xl bg-muted" />
          <div className="flex gap-3">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-8 flex-1 rounded-full bg-muted" />
            ))}
          </div>
          <div className="space-y-4 rounded-admin-card bg-admin-card p-6 shadow-admin">
            <div className="h-4 w-1/3 rounded bg-muted" />
            <div className="h-11 rounded-xl bg-muted" />
            <div className="h-4 w-1/4 rounded bg-muted" />
            <div className="h-24 rounded-xl bg-muted" />
          </div>
        </div>
        <span className="sr-only">Loading product...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-2xl mx-auto">
        <ErrorBlock
          message={loadError}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setLoadAttempt((attempt) => attempt + 1);
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-admin-card flex items-center justify-center">
          <Package className="w-5 h-5 text-charcoal" />
        </div>
        <div>
          <h1 className="text-2xl text-charcoal">{isEdit ? "Edit Product" : "New Product"}</h1>
          <p className="text-sm text-muted-foreground">
            {isEdit ? "Update product information" : "Add a new product to your catalog"}
          </p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center mb-8">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center flex-1">
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                  i < step
                    ? "bg-burgundy text-cream"
                    : i === step
                      ? "bg-charcoal text-cream"
                      : "bg-border text-muted-foreground"
                }`}
              >
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <div className="hidden sm:block">
                <p
                  className={`text-sm font-medium ${
                    i <= step ? "text-charcoal" : "text-muted-foreground"
                  }`}
                >
                  {s.label}
                </p>
                <p className="text-xs text-muted-foreground">{s.description}</p>
              </div>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-px mx-3 ${i < step ? "bg-burgundy" : "bg-border"}`} />
            )}
          </div>
        ))}
      </div>

      {error && (
        <p
          className="mb-4 rounded-xl bg-burgundy/10 p-3 text-base md:text-sm text-burgundy"
          role="alert"
        >
          {error}
        </p>
      )}

      <form onSubmit={onFormSubmit} noValidate>
        {/* Step content */}
        <div className="bg-admin-card rounded-admin-card shadow-admin p-4 md:p-6 min-h-[320px]">
          {/* Step 1: Details */}
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <label htmlFor="pf-name" className="block text-sm font-medium text-charcoal mb-1.5">
                  Product Name
                </label>
                <input
                  id="pf-name"
                  type="text"
                  className={errors.name ? inputClassInvalid : inputClass}
                  placeholder="e.g. Classic Tuxedo Loafer"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
                <FieldError message={errors.name?.message} />
              </div>
              <div>
                <label
                  htmlFor="pf-description"
                  className="block text-sm font-medium text-charcoal mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="pf-description"
                  rows={4}
                  className={`${errors.description ? inputClassInvalid : inputClass} resize-none`}
                  placeholder="Describe the product materials, craftsmanship, and details..."
                  aria-invalid={Boolean(errors.description)}
                  {...register("description")}
                />
                <FieldError message={errors.description?.message} />
              </div>
              <div>
                <label
                  htmlFor="pf-category"
                  className="block text-sm font-medium text-charcoal mb-1.5"
                >
                  Category
                </label>
                <input
                  id="pf-category"
                  type="text"
                  className={errors.category ? inputClassInvalid : inputClass}
                  placeholder="e.g. Loafers, Oxfords, Boots"
                  aria-invalid={Boolean(errors.category)}
                  {...register("category")}
                />
                <FieldError message={errors.category?.message} />
              </div>

              <div className="border-t border-border pt-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-charcoal">Can be customised?</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Optional. When on, the product page shows &quot;Change the leather&quot; and
                      opens Craft with this base.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={craftEnabled}
                    onClick={() => setCraftEnabled((v) => !v)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${craftEnabled ? "border-charcoal bg-charcoal" : "border-border bg-white"}`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${craftEnabled ? "translate-x-6 bg-cream" : "translate-x-1"}`}
                    />
                  </button>
                </div>
                {craftEnabled && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-charcoal mb-1.5">
                        Model
                      </label>
                      <select
                        className={inputClass}
                        value={craftModel}
                        onChange={(e) => setCraftModel(e.target.value as "derby" | "moccasin")}
                      >
                        <option value="derby">Derby</option>
                        <option value="moccasin">Moccasin</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-charcoal mb-1.5">
                        Toe / front
                      </label>
                      <select
                        className={inputClass}
                        value={craftToe}
                        onChange={(e) => setCraftToe(e.target.value as "cap" | "plain")}
                      >
                        <option value="cap">
                          {craftModel === "moccasin" ? "Penny strap" : "Cap toe"}
                        </option>
                        <option value="plain">
                          {craftModel === "moccasin" ? "Plain apron" : "Plain toe"}
                        </option>
                      </select>
                    </div>
                    <p className="sm:col-span-2 text-xs text-muted-foreground">
                      Saves a default leather base for this model. You can refine the base later in
                      product data.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Pricing */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="pf-price"
                  className="block text-sm font-medium text-charcoal mb-1.5"
                >
                  Price
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                    DH
                  </span>
                  <input
                    id="pf-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className={`${errors.price ? inputClassInvalid : inputClass} pl-8 pr-4`}
                    placeholder="0.00"
                    aria-invalid={Boolean(errors.price)}
                    {...register("price")}
                  />
                </div>
                <FieldError message={errors.price?.message} />
              </div>
            </div>
          )}

          {/* Step 3: Colors & Images */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Color tabs */}
              <div className="flex items-center gap-2 flex-wrap">
                {fields.map((field, i) => (
                  <Fragment key={field.id}>
                    <button
                      type="button"
                      onClick={() => setActiveColorIdx(i)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
                        activeColorIdx === i
                          ? "border-charcoal bg-charcoal text-cream"
                          : "border-border hover:border-charcoal"
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-border/50"
                        style={{
                          backgroundColor: colorsValues[i]?.hex || "#000000",
                        }}
                      />
                      {colorsValues[i]?.name || `Color ${i + 1}`}
                    </button>
                    {fields.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove color ${colorsValues[i]?.name || i + 1}`}
                        onClick={() => removeColor(i)}
                        className="min-h-11 min-w-11 rounded-full text-admin-muted hover:bg-muted hover:text-burgundy"
                      >
                        <X className="mx-auto h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </Fragment>
                ))}
                <button
                  type="button"
                  onClick={addColor}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg border border-dashed border-border text-base md:text-sm text-muted-foreground hover:border-charcoal hover:text-charcoal transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Color
                </button>
              </div>

              {colorsRootError && (
                <p className="text-sm text-burgundy" role="alert">
                  {colorsRootError}
                </p>
              )}

              {/* Active color form */}
              {fields.length > 0 && (
                <div className="border border-border rounded-lg p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="pf-color-name"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        Color Name
                      </label>
                      <input
                        id="pf-color-name"
                        type="text"
                        className={
                          colorErrors?.[activeColorIdx]?.name ? inputClassInvalid : inputClass
                        }
                        placeholder="e.g. Black, Brown, Burgundy"
                        aria-invalid={Boolean(colorErrors?.[activeColorIdx]?.name)}
                        {...register(`colors.${activeColorIdx}.name`)}
                      />
                      <FieldError message={colorErrors?.[activeColorIdx]?.name?.message} />
                    </div>
                    <div>
                      <label
                        htmlFor="pf-color-hex"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        Color
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          id="pf-color-hex"
                          type="color"
                          className="w-10 h-10 rounded-lg border border-border cursor-pointer"
                          {...register(`colors.${activeColorIdx}.hex`)}
                        />
                        <span className="text-sm text-muted-foreground">
                          {colorsValues[activeColorIdx]?.hex || "#000000"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Images for this color */}
                  <div>
                    <label className="block text-sm font-medium text-charcoal mb-1.5">
                      Images ({colorsValues[activeColorIdx]?.images?.length || 0})
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleFileUpload}
                      aria-label="Upload images"
                    />
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full min-h-11 border-2 border-dashed rounded-2xl p-4 text-center transition-colors disabled:cursor-wait ${
                        colorErrors?.[activeColorIdx]?.images
                          ? "border-burgundy"
                          : uploading
                            ? "border-brass/40 bg-brass/5"
                            : "border-border hover:border-brass/50"
                      }`}
                    >
                      <CloudUpload
                        className={`w-8 h-8 mx-auto mb-2 ${
                          uploading ? "text-admin-muted animate-pulse" : "text-admin-muted"
                        }`}
                      />
                      <p className="text-sm text-muted-foreground">
                        {uploading ? "Uploading..." : "Click to upload images for this color"}
                      </p>
                    </button>
                    <FieldError message={colorErrors?.[activeColorIdx]?.images?.message} />
                    {(colorsValues[activeColorIdx]?.images?.length || 0) > 0 && (
                      <div className="mt-3 grid grid-cols-4 gap-2 md:grid-cols-5">
                        {(colorsValues[activeColorIdx]?.images ?? []).map((img, i) => {
                          const selectedCover =
                            formValues.coverImage || colorsValues[0]?.images?.[0] || "";
                          const isCover = selectedCover === img;
                          return (
                            <div
                              key={`${img}-${i}`}
                              className={`group relative aspect-square overflow-hidden rounded-lg border ${
                                isCover ? "border-brass ring-1 ring-brass" : "border-border"
                              }`}
                            >
                              <Image src={img} alt="" fill className="object-cover" />
                              <button
                                type="button"
                                aria-label="Remove image"
                                onClick={() => removeImageFromColor(activeColorIdx, i)}
                                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setValue("coverImage", img, { shouldDirty: true })}
                                className={`absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] transition-opacity ${
                                  isCover
                                    ? "bg-charcoal/85 text-white"
                                    : "bg-white/90 text-charcoal opacity-0 focus:opacity-100 group-hover:opacity-100"
                                }`}
                                aria-label={isCover ? "Cover image" : "Set as cover image"}
                              >
                                <Star className={`h-2.5 w-2.5 ${isCover ? "fill-current" : ""}`} />
                                {isCover ? "Cover" : "Set cover"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Sizes for this color */}
                  <div>
                    <label
                      htmlFor="pf-size-input"
                      className="block text-sm font-medium text-charcoal mb-1.5"
                    >
                      Available Sizes
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        id="pf-size-input"
                        type="text"
                        inputMode="text"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSizeToColor(activeColorIdx);
                          }
                        }}
                        className="flex-1 min-w-0 border border-border rounded-xl px-3 py-2.5 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-focus/40 focus:border-focus transition-colors"
                        placeholder="e.g. 42"
                        {...register(`colors.${activeColorIdx}.sizeInput`)}
                      />
                      <button
                        type="button"
                        onClick={() => addSizeToColor(activeColorIdx)}
                        className="min-h-11 px-4 py-2.5 border border-border rounded-xl text-base md:text-sm font-medium hover:bg-muted transition-colors flex-shrink-0"
                      >
                        Add
                      </button>
                    </div>
                    {(colorsValues[activeColorIdx]?.sizes?.length || 0) > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {(colorsValues[activeColorIdx]?.sizes ?? []).map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full text-base md:text-sm"
                          >
                            {s}
                            <button
                              type="button"
                              aria-label={`Remove size ${s}`}
                              onClick={() => removeSizeFromColor(activeColorIdx, s)}
                              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-admin-muted hover:text-charcoal"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {fields.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Palette className="w-10 h-10 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Add at least one color variant to continue</p>
                </div>
              )}

              {/* Stock per size */}
              {stockSizes.length > 0 && (
                <div className="mt-6 pt-6 border-t border-border">
                  <p className="text-sm font-medium text-charcoal mb-1">Stock per size</p>
                  <p className="text-xs text-muted-foreground mb-3">
                    Units customers can buy per size. 0 marks a size sold out; when every size is 0
                    the product is hidden from the shop.
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {stockSizes.map((size) => (
                      <label key={size} className="block">
                        <span className="block text-xs text-muted-foreground mb-1">{size}</span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          className={stockErrors?.[size] ? inputClassInvalid : inputClass}
                          {...register(`stock.${size}`, {
                            valueAsNumber: true,
                            value: formValues.stock?.[size] ?? 10,
                          })}
                        />
                        <FieldError message={stockErrors?.[size]?.message} />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Review */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Name</p>
                  <p className="text-sm font-medium text-charcoal">{formValues.name || "—"}</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Category</p>
                  <p className="text-sm font-medium text-charcoal">{formValues.category || "—"}</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Price</p>
                  <p className="text-sm font-medium text-charcoal">{formValues.price || "0"} DH</p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Colors</p>
                  <div className="flex flex-wrap gap-2">
                    {colorsValues.map((c, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-2 py-1 bg-muted rounded text-base md:text-xs"
                      >
                        <span
                          className="w-3 h-3 rounded-full border"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name} — {c.images?.length ?? 0} imgs, {c.sizes?.length ?? 0} sizes
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Description</p>
                <p className="text-sm text-charcoal">{formValues.description || "—"}</p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <button
            type="button"
            onClick={() => (step === 0 ? router.back() : setStep(step - 1))}
            className="flex items-center gap-2 px-4 py-2.5 text-base md:text-sm font-medium text-muted-foreground hover:text-charcoal transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            {step === 0 ? "Cancel" : "Back"}
          </button>

          {step < steps.length - 1 ? (
            <button
              type="submit"
              className="flex min-h-11 items-center gap-2 px-6 py-2.5 bg-burgundy text-cream text-base md:text-sm font-medium rounded-full hover:bg-charcoal transition-colors"
            >
              Continue
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving}
              className="flex min-h-11 items-center gap-2 px-6 py-2.5 bg-burgundy text-cream text-base md:text-sm font-medium rounded-full hover:bg-charcoal transition-colors disabled:opacity-50"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isEdit ? "Saving..." : "Creating..."}
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  {isEdit ? "Save Changes" : "Create Product"}
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
