export default function WalletLoading() {
  return (
    <div className="space-y-6">
      <div className="h-9 w-32 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
      <div className="rounded-lg bg-primary/5 p-4 dark:bg-primary/10">
        <div className="h-6 w-24 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
        <div className="mt-2 h-10 w-36 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
          <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
          <div className="mt-3 h-10 w-full rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
        </div>
        <div className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
          <div className="h-4 w-36 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
          <div className="mt-3 space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 w-full rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
        <div className="h-4 w-40 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
        <div className="mt-3 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex gap-4">
              <div className="h-5 w-20 rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
              <div className="h-5 w-24 rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
              <div className="h-5 w-16 rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
