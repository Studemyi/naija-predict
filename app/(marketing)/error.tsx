"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Marketing page error:", error);
  }, [error]);

  return (
    <div style={{ margin: "50px auto", maxWidth: "600px", padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Something went wrong!</h1>
      <p style={{ color: "#666" }}>
        <strong>Error:</strong> {error.message}
      </p>
      <details style={{ marginTop: "20px", padding: "10px", background: "#f5f5f5", borderRadius: "4px" }}>
        <summary>Error details</summary>
        <pre style={{ overflow: "auto", fontSize: "12px", marginTop: "10px" }}>
          {error.stack}
        </pre>
      </details>
      <button
        onClick={reset}
        style={{
          marginTop: "20px",
          padding: "10px 20px",
          background: "#2ecc71",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
          fontSize: "16px",
        }}
      >
        Try again
      </button>
    </div>
  );
}
