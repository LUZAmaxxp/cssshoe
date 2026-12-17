import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";

type SessionUser = { role?: string };

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const role = (session?.user as SessionUser | undefined)?.role;

  if (!session?.user || (role !== "owner" && role !== "staff")) {
    redirect("/admin/login");
  }

  return <AdminShell>{children}</AdminShell>;
}
