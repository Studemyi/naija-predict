export default function ProfileLoading() {
  return (
    <div className="space-y-8">
      <div className="h-9 w-48 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
      <div className="rounded-lg bg-white p-6 shadow dark:bg-gray-800">
        <div className="h-5 w-28 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i}>
              <div className="mb-1 h-3 w-24 rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
              <div className="h-10 w-full rounded bg-gray-100 dark:bg-gray-800 motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
        <div className="mt-4 h-10 w-24 rounded bg-gray-200 dark:bg-gray-700 motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
