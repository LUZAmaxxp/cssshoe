export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background"
    >
      <div
        className="absolute -left-24 -top-24 h-[38rem] w-[38rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle at 30% 30%, var(--ambient-brass) 0%, rgba(201,168,118,0.12) 38%, transparent 72%)",
        }}
      />
      <div
        className="absolute -right-20 top-24 hidden h-[34rem] w-[34rem] rounded-full md:block"
        style={{
          background:
            "radial-gradient(circle at 70% 35%, var(--ambient-burgundy) 0%, rgba(114,47,55,0.08) 40%, transparent 72%)",
        }}
      />
      <div
        className="absolute bottom-[-10rem] left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(201,168,118,0.3) 0%, rgba(201,168,118,0.08) 42%, transparent 74%)",
        }}
      />
    </div>
  );
}
