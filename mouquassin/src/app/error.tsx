"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          background: "#f2ede6",
          color: "#0d0c0a",
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          margin: 0,
        }}
      >
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>
            Something went wrong
          </h1>
          <p style={{ color: "#666", marginBottom: "1.5rem" }}>
            An unexpected error occurred. Please try again.
          </p>
          <button
            onClick={reset}
            style={{
              background: "#0d0c0a",
              color: "#f2ede6",
              border: "none",
              padding: "0.75rem 1.5rem",
              cursor: "pointer",
              marginRight: "0.5rem",
              textTransform: "uppercase",
              fontSize: "0.75rem",
              letterSpacing: "0.1em",
            }}
          >
            Try again
          </button>
          <Link
            href="/"
            style={{
              border: "1px solid #0d0c0a",
              padding: "0.75rem 1.5rem",
              textDecoration: "none",
              color: "#0d0c0a",
              textTransform: "uppercase",
              fontSize: "0.75rem",
              letterSpacing: "0.1em",
            }}
          >
            Home
          </Link>
        </div>
      </body>
    </html>
  );
}
