"use client";

import { useState } from "react";

export function AdminExportButtons() {
  const [loading, setLoading] = useState<string | null>(null);

  const handleExport = async (type: "users" | "activity" | "financial") => {
    setLoading(type);
    try {
      const res = await fetch(`/api/admin/export?type=${type}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Export failed.");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="(.+)"/);
      const filename = match?.[1] ?? `naija-predict-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">Export:</span>
      <button
        type="button"
        onClick={() => handleExport("users")}
        disabled={!!loading}
        className="btn btn-secondary px-3 py-1.5 text-sm"
      >
        {loading === "users" ? "Exporting..." : "Users"}
      </button>
      <button
        type="button"
        onClick={() => handleExport("activity")}
        disabled={!!loading}
        className="btn btn-secondary px-3 py-1.5 text-sm"
      >
        {loading === "activity" ? "Exporting..." : "Activity"}
      </button>
      <button
        type="button"
        onClick={() => handleExport("financial")}
        disabled={!!loading}
        className="btn btn-secondary px-3 py-1.5 text-sm"
      >
        {loading === "financial" ? "Exporting..." : "Financial"}
      </button>
    </div>
  );
}
