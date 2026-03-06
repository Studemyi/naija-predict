"use client";

type ViewType = "spreadsheet" | "timeline" | "calendar" | "board";

interface ViewTabsProps {
  activeView?: ViewType;
  onViewChange?: (view: ViewType) => void;
  /** Hide view tabs when not needed (e.g. on dashboard home). */
  showTabs?: boolean;
}

const TABS: { id: ViewType; label: string }[] = [
  { id: "spreadsheet", label: "Spreadsheet" },
  { id: "timeline", label: "Timeline" },
  { id: "calendar", label: "Calendar" },
  { id: "board", label: "Board" }
];

export function ViewTabs({
  activeView = "spreadsheet",
  onViewChange,
  showTabs = true
}: ViewTabsProps) {
  if (!showTabs) return null;

  return (
    <div className="flex items-center gap-1 border-b border-gray-200 dark:border-gray-700">
      {TABS.map((tab) => {
        const isActive = activeView === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onViewChange?.(tab.id)}
            className={`relative px-4 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "text-primary dark:text-primary"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
            }`}
          >
            {tab.label}
            {isActive && (
              <span
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary dark:bg-primary"
                aria-hidden
              />
            )}
          </button>
        );
      })}
      <button
        type="button"
        className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
        aria-label="Add view"
      >
        +
      </button>
    </div>
  );
}
