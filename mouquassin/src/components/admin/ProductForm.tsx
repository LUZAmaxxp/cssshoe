"use client";

import { useEffect, useState, useRef } from "react";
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
  Loader2,
} from "lucide-react";
import { productFormSchema, type ProductFormValues } from "@/lib/validations/product";
import type { Product } from "@/lib/types";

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
  "w-full border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy transition-colors";

const inputClassInvalid =
  "w-full border border-red-500 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy transition-colors";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs text-red-600 mt-1" role="alert">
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
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
  const stockErrors = errors.stock as
    | Record<string, { message?: string } | undefined>
    | undefined;

  const colorsRootError =
    errors.colors && !Array.isArray(errors.colors)
      ? errors.colors.message
      : undefined;
  const colorErrors = Array.isArray(errors.colors) ? errors.colors : undefined;

  useEffect(() => {
    if (!productId) return;
    const controller = new AbortController();
    fetch(`/api/products/${productId}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Product | null) => {
        if (!data || controller.signal.aborted) return;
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
        reset({
          name: data.name,
          description: data.description,
          category: data.category,
          price: String(data.price),
          colors,
          stock: data.stock ?? {},
        });
        setActiveColorIdx(0);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Failed to load product");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [productId, reset]);

  const addColor = () => {
    append({ name: "", hex: "#000000", images: [], sizes: [], sizeInput: "" });
    setActiveColorIdx(fields.length);
  };

  const removeColor = (idx: number) => {
    remove(idx);
    const nextLen = fields.length - 1;
    setActiveColorIdx((prev) =>
      prev >= nextLen ? Math.max(0, nextLen - 1) : prev
    );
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
    } catch {
      setError("Failed to upload image");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImageFromColor = (colorIdx: number, imgIdx: number) => {
    const imgs = getValues(`colors.${colorIdx}.images`);
    setValue(
      `colors.${colorIdx}.images`,
      imgs.filter((_, i) => i !== imgIdx),
      { shouldDirty: true, shouldValidate: true }
    );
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

      // One quantity per current size; unset entries fall back to 10.
      const stock: Record<string, number> = {};
      for (const size of allSizes) {
        const value = values.stock?.[size];
        stock[size] = typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : 10;
      }

      const payload = {
        name: values.name,
        description: values.description,
        price: Number(values.price),
        category: values.category,
        images: allImages,
        sizes: allSizes,
        colors: values.colors.map((c) => ({
          name: c.name,
          hex: c.hex,
          images: c.images,
          sizes: c.sizes,
        })),
        stock,
      };

      const res = await fetch(
        isEdit ? `/api/products/${productId}` : "/api/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(
          data.error ||
            (isEdit ? "Failed to update product" : "Failed to create product")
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

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-lg bg-burgundy/10 flex items-center justify-center">
          <Package className="w-5 h-5 text-burgundy" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-charcoal">
            {isEdit ? "Edit Product" : "New Product"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEdit
              ? "Update product information"
              : "Add a new product to your catalog"}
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
                    ? "bg-burgundy text-white"
                    : i === step
                    ? "bg-charcoal text-white"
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
              <div
                className={`flex-1 h-px mx-3 ${
                  i < step ? "bg-burgundy" : "bg-border"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      <form onSubmit={onFormSubmit} noValidate>
        {/* Step content */}
        <div className="bg-white rounded-xl border border-border p-4 md:p-6 min-h-[320px]">
          {/* Step 1: Details */}
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="pf-name"
                  className="block text-sm font-medium text-charcoal mb-1.5"
                >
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
                  className={`${
                    errors.description ? inputClassInvalid : inputClass
                  } resize-none`}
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
                    className={`${
                      errors.price ? inputClassInvalid : inputClass
                    } pl-8 pr-4`}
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
                  <button
                    key={field.id}
                    type="button"
                    onClick={() => setActiveColorIdx(i)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
                      activeColorIdx === i
                        ? "border-charcoal bg-charcoal text-white"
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
                    {fields.length > 1 && (
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`Remove color ${colorsValues[i]?.name || i + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeColor(i);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            removeColor(i);
                          }
                        }}
                        className="ml-1 hover:text-red-400"
                      >
                        <X className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={addColor}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg border border-dashed border-border text-sm text-muted-foreground hover:border-charcoal hover:text-charcoal transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Color
                </button>
              </div>

              {colorsRootError && (
                <p className="text-sm text-red-600" role="alert">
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
                          colorErrors?.[activeColorIdx]?.name
                            ? inputClassInvalid
                            : inputClass
                        }
                        placeholder="e.g. Black, Brown, Burgundy"
                        aria-invalid={Boolean(colorErrors?.[activeColorIdx]?.name)}
                        {...register(`colors.${activeColorIdx}.name`)}
                      />
                      <FieldError
                        message={colorErrors?.[activeColorIdx]?.name?.message}
                      />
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
                    <div
                      onClick={() => !uploading && fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !uploading)
                          fileInputRef.current?.click();
                      }}
                      role="button"
                      tabIndex={0}
                      className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                        colorErrors?.[activeColorIdx]?.images
                          ? "border-red-400"
                          : uploading
                          ? "border-burgundy/30 bg-burgundy/5"
                          : "border-border hover:border-burgundy/50"
                      }`}
                    >
                      <CloudUpload
                        className={`w-8 h-8 mx-auto mb-2 ${
                          uploading
                            ? "text-burgundy animate-pulse"
                            : "text-muted-foreground"
                        }`}
                      />
                      <p className="text-sm text-muted-foreground">
                        {uploading
                          ? "Uploading..."
                          : "Click to upload images for this color"}
                      </p>
                    </div>
                    <FieldError
                      message={colorErrors?.[activeColorIdx]?.images?.message}
                    />
                    {(colorsValues[activeColorIdx]?.images?.length || 0) > 0 && (
                      <div className="grid grid-cols-4 md:grid-cols-5 gap-2 mt-3">
                        {(colorsValues[activeColorIdx]?.images ?? []).map((img, i) => (
                          <div
                            key={i}
                            className="relative aspect-square group rounded-lg overflow-hidden border border-border"
                          >
                            <Image src={img} alt="" fill className="object-cover" />
                            <button
                              type="button"
                              aria-label="Remove image"
                              onClick={() => removeImageFromColor(activeColorIdx, i)}
                              className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                            {i === 0 && (
                              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-charcoal/80 text-white text-[9px] rounded-full">
                                Cover
                              </span>
                            )}
                          </div>
                        ))}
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
                        className="flex-1 min-w-0 border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy transition-colors"
                        placeholder="e.g. 42"
                        {...register(`colors.${activeColorIdx}.sizeInput`)}
                      />
                      <button
                        type="button"
                        onClick={() => addSizeToColor(activeColorIdx)}
                        className="px-4 py-2.5 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors flex-shrink-0"
                      >
                        Add
                      </button>
                    </div>
                    {(colorsValues[activeColorIdx]?.sizes?.length || 0) > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {(colorsValues[activeColorIdx]?.sizes ?? []).map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full text-sm"
                          >
                            {s}
                            <button
                              type="button"
                              aria-label={`Remove size ${s}`}
                              onClick={() => removeSizeFromColor(activeColorIdx, s)}
                              className="text-muted-foreground hover:text-charcoal"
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
                  <p className="text-sm">
                    Add at least one color variant to continue
                  </p>
                </div>
              )}

              {/* Stock per size */}
              {stockSizes.length > 0 && (
                <div className="mt-6 pt-6 border-t border-border">
                  <p className="text-sm font-medium text-charcoal mb-1">
                    Stock per size
                  </p>
                  <p className="text-xs text-muted-foreground mb-3">
                    Units customers can buy per size. 0 marks a size sold out;
                    when every size is 0 the product is hidden from the shop.
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {stockSizes.map((size) => (
                      <label key={size} className="block">
                        <span className="block text-xs text-muted-foreground mb-1">
                          {size}
                        </span>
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
                  <p className="text-sm font-medium text-charcoal">
                    {formValues.name || "—"}
                  </p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Category</p>
                  <p className="text-sm font-medium text-charcoal">
                    {formValues.category || "—"}
                  </p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Price</p>
                  <p className="text-sm font-medium text-charcoal">
                    {formValues.price || "0"} DH
                  </p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Colors</p>
                  <div className="flex flex-wrap gap-2">
                    {colorsValues.map((c, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-2 py-1 bg-muted rounded text-xs"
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

              {error && (
                <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg" role="alert">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <button
            type="button"
            onClick={() => (step === 0 ? router.back() : setStep(step - 1))}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-charcoal transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            {step === 0 ? "Cancel" : "Back"}
          </button>

          {step < steps.length - 1 ? (
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 bg-charcoal text-white text-sm font-medium rounded-lg hover:bg-charcoal/90 transition-colors"
            >
              Continue
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-burgundy text-white text-sm font-medium rounded-lg hover:bg-burgundy/90 transition-colors disabled:opacity-50"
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
