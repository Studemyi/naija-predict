"use client";

type Variant = "neutral" | "success" | "warning" | "danger";

interface AdminBadgeProps {
  children: React.ReactNode;
  variant?: Variant;
}

const variantClass: Record<Variant, string> = {
  neutral: "admin-badge admin-badge-neutral",
  success: "admin-badge admin-badge-success",
  warning: "admin-badge admin-badge-warning",
  danger: "admin-badge admin-badge-danger"
};

export function AdminBadge({ children, variant = "neutral" }: AdminBadgeProps) {
  return <span className={variantClass[variant]}>{children}</span>;
}
