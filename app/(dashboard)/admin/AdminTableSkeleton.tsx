export function AdminTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="card overflow-hidden">
      <div className="p-6">
        <div className="animate-pulse">
          <div className="mb-4 flex gap-4">
            <div className="h-9 w-24 rounded-lg bg-gray-200 dark:bg-gray-700" />
            <div className="h-9 w-32 rounded-lg bg-gray-200 dark:bg-gray-700" />
            <div className="h-9 w-28 rounded-lg bg-gray-200 dark:bg-gray-700" />
          </div>
          <div className="overflow-x-auto">
            <table className="admin-table w-full min-w-[720px] text-left">
              <thead>
                <tr>
                  {Array.from({ length: 8 }).map((_, i) => (
                    <th key={i}>
                      <div className="h-4 w-16 rounded bg-gray-200 dark:bg-gray-700" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: rows }).map((_, rowIndex) => (
                  <tr key={rowIndex}>
                    {Array.from({ length: 8 }).map((_, cellIndex) => (
                      <td key={cellIndex}>
                        <div
                          className="h-4 rounded bg-gray-100 dark:bg-gray-800"
                          style={{ width: cellIndex === 1 ? "80%" : "60%" }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
