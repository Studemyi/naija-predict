"use client";

interface TaskTableProps {
  children: React.ReactNode;
  /** Show checkbox column (e.g. for bulk select). */
  showCheckbox?: boolean;
  /** Show assignee column. */
  showAssignee?: boolean;
  /** Show due date column. */
  showDueDate?: boolean;
  /** Show priority column. */
  showPriority?: boolean;
  /** Show progress column. */
  showProgress?: boolean;
  /** Column headers; defaults to Task, Description, Assignee, Due Date, Priority, Progress, Actions as per visibility. */
  childrenHeader?: React.ReactNode;
  /** If true, only render wrapper and table with no thead (caller provides full table). */
  headless?: boolean;
  className?: string;
}

export function TaskTable({
  children,
  showCheckbox = true,
  showAssignee = false,
  showDueDate = true,
  showPriority = true,
  showProgress = true,
  childrenHeader,
  headless = false,
  className = ""
}: TaskTableProps) {
  if (headless) {
    return (
      <div className={`overflow-x-auto ${className}`}>
        <table className="dashboard-task-table w-full min-w-[720px] text-left text-sm">
          {children}
        </table>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="dashboard-task-table w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr>
            {childrenHeader ?? (
              <>
                {showCheckbox && (
                  <th className="w-10 py-3 pl-4 pr-2 font-medium text-gray-500 dark:text-gray-400">
                    <span className="sr-only">Select</span>
                  </th>
                )}
                <th className="min-w-[180px] py-3 pl-2 pr-4 font-medium text-gray-500 dark:text-gray-400">
                  Task
                </th>
                <th className="min-w-[120px] py-3 px-4 font-medium text-gray-500 dark:text-gray-400">
                  Description
                </th>
                {showAssignee && (
                  <th className="w-28 py-3 px-4 font-medium text-gray-500 dark:text-gray-400">
                    Assignee
                  </th>
                )}
                {showDueDate && (
                  <th className="w-36 py-3 px-4 font-medium text-gray-500 dark:text-gray-400">
                    Due Date
                  </th>
                )}
                {showPriority && (
                  <th className="w-24 py-3 px-4 font-medium text-gray-500 dark:text-gray-400">
                    Priority
                  </th>
                )}
                {showProgress && (
                  <th className="w-24 py-3 px-4 font-medium text-gray-500 dark:text-gray-400">
                    Progress
                  </th>
                )}
                <th className="w-20 py-3 pl-4 pr-4 text-right font-medium text-gray-500 dark:text-gray-400">
                  <span className="sr-only">Actions</span>
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Priority pill for use inside table cells. */
export function TaskTablePriority({
  level
}: {
  level: "urgent" | "normal" | "low";
}) {
  const styles =
    level === "urgent"
      ? "bg-red-500 text-white"
      : level === "normal"
        ? "bg-emerald-500 text-white"
        : "bg-gray-400 text-white dark:bg-gray-500 dark:text-gray-100";
  const label = level.charAt(0).toUpperCase() + level.slice(1);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles}`}
    >
      <span aria-hidden>🚩</span>
      {label}
    </span>
  );
}

/** Progress bar for use inside table cells. */
export function TaskTableProgress({ value }: { value: number }) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-16 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div
          className="h-full rounded-full bg-primary dark:bg-primary"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
        {pct}%
      </span>
    </div>
  );
}

/** Avatar with initials fallback. */
export function TaskTableAvatar({
  initials,
  src
}: {
  initials: string;
  src?: string | null;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className="h-8 w-8 rounded-full object-cover ring-1 ring-gray-200 dark:ring-gray-600"
      />
    );
  }
  return (
    <span
      className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold text-primary dark:bg-primary/30 dark:text-primary"
      aria-hidden
    >
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}
