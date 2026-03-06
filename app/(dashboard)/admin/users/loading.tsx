export default function AdminUsersLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="h-8 w-32 rounded bg-gray-200 dark:bg-gray-700" />
        <div className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-700" />
      </div>
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="space-y-3">
          <div className="flex gap-4 border-b border-gray-200 pb-2 dark:border-gray-700">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-700" />
            ))}
          </div>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              {Array.from({ length: 10 }).map((_, j) => (
                <div key={j} className="h-4 flex-1 rounded bg-gray-100 dark:bg-gray-700/50" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
