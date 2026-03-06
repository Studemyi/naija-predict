import type { ReactNode } from "react";

interface AdminPageHeaderProps {
  title: string;
  caption?: string;
  actions?: ReactNode;
  secondary?: ReactNode;
}

export function AdminPageHeader({
  title,
  caption,
  actions,
  secondary
}: AdminPageHeaderProps) {
  const hasRight = actions ?? secondary;
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="heading-page text-primary">{title}</h1>
        {caption && <p className="caption">{caption}</p>}
      </div>
      {hasRight && (
        <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:gap-4">
          {secondary}
          {actions}
        </div>
      )}
    </div>
  );
}
