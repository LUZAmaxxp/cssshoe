// Passthrough: dashboard shell + auth live in (dashboard)/layout.tsx;
// login stays outside the shell so managers see a clean sign-in page.
export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
