export default function MarketsLoading() {
  return (
    <div className="space-y-6">
      <div className="h-9 w-56 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
      <div className="h-5 w-72 rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
          >
            <div className="mb-3 h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
            <div className="mb-2 h-3 w-1/2 rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
            <div className="h-10 w-full rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
