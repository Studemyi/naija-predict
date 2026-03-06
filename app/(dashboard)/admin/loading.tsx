export default function AdminLoading() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
      <div className="h-4 w-72 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
      <div className="h-64 animate-pulse rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50" />
    </div>
  );
}
