"use client";

import { Suspense } from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { loginSchema, type LoginValues } from "@/lib/validations/auth";
import { Loader2, Lock, Mail } from "lucide-react";
import { Card } from "@/components/admin/ui/Card";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/admin";

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password");
        setLoading(false);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("Unable to sign in. Please try again.");
      setLoading(false);
    }
  };

  const inputClass = (invalid: boolean) =>
    `w-full min-h-11 rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brass/40 focus:border-brass ${
      invalid ? "border-burgundy" : "border-border"
    }`;

  return (
    <div className="admin-shell flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="admin-arc text-center mb-8" style={{ animationDelay: "40ms" }}>
          <h1 className="font-brand text-[28px] text-charcoal">Lyzane</h1>
          <p className="admin-late text-sm tracking-wide text-brass-dark mt-1">Manager portal</p>
        </div>

        <Card className="admin-arc p-6 sm:p-8" style={{ animationDelay: "140ms" }}>
          <h2 className="text-xl font-semibold text-center mb-6">Sign In</h2>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="text-sm font-medium text-charcoal flex items-center gap-2 mb-1">
                <Mail className="w-4 h-4" aria-hidden="true" /> Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                className={inputClass(Boolean(errors.email))}
                placeholder="admin@lyzane.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-burgundy mt-1" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="text-sm font-medium text-charcoal flex items-center gap-2 mb-1">
                <Lock className="w-4 h-4" aria-hidden="true" /> Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                className={inputClass(Boolean(errors.password))}
                placeholder="••••••••"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-burgundy mt-1" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            {error && (
              <p className="text-sm text-burgundy bg-burgundy/10 p-3 rounded-xl" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="press w-full min-h-11 bg-burgundy text-cream py-2.5 rounded-full text-sm font-medium hover:bg-charcoal disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-shell flex min-h-screen items-center justify-center bg-background" role="status" aria-label="Loading sign in">
          <Loader2 className="w-6 h-6 animate-spin text-charcoal" aria-hidden="true" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
