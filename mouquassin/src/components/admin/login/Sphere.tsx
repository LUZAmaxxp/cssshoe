interface SphereProps {
  size: number;
  className?: string;
}

export function Sphere({ size, className = "" }: SphereProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background:
          "radial-gradient(circle at 32% 28%, #f1dcb4, #c9a876 38%, #7a5f35 78%, #2c2113)",
        boxShadow: "0 30px 50px rgba(0, 0, 0, 0.45)",
      }}
    >
      <div
        aria-hidden="true"
        className="absolute rounded-full"
        style={{
          width: size * 1.6,
          height: size * 1.6,
          left: -size * 0.3,
          top: -size * 0.3,
          border: "1px solid rgba(255, 255, 255, 0.15)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute rounded-full"
        style={{
          width: size * 1.6,
          height: size * 1.6,
          left: -size * 0.3,
          top: -size * 0.3,
          border: "1px solid rgba(255, 255, 255, 0.22)",
        }}
      />
    </div>
  );
}
