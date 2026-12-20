import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { LoginCard } from "@/components/admin/login/LoginCard";

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div
          className="admin-shell flex min-h-dvh items-center justify-center bg-background p-4"
          role="status"
          aria-label="Loading sign in"
        >
          <Loader2 className="w-6 h-6 animate-spin text-charcoal" aria-hidden="true" />
        </div>
      }
    >
      <LoginCard />
    </Suspense>
  );
}
