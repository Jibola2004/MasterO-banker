export default function UsersLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-md bg-gray-200" />
        <div className="h-4 w-96 rounded-md bg-gray-100" />
      </div>

      {/* Filter Toolbar Skeleton */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-9 rounded-md bg-gray-100" />
        <div className="h-9 rounded-md bg-gray-100" />
        <div className="h-9 rounded-md bg-gray-100" />
        <div className="h-9 rounded-md bg-gray-100" />
      </div>

      {/* Users Table Skeleton */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-3.5">
          <div className="grid grid-cols-4 gap-4">
            <div className="h-3.5 w-20 rounded bg-gray-200" />
            <div className="h-3.5 w-28 rounded bg-gray-200" />
            <div className="h-3.5 w-16 rounded bg-gray-200" />
            <div className="h-3.5 w-24 rounded bg-gray-200" />
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {[1, 2, 3, 4, 5, 6].map((row) => (
            <div
              key={row}
              className="grid grid-cols-1 items-center gap-4 px-6 py-4 sm:grid-cols-4"
            >
              <div className="space-y-1.5">
                <div className="h-4 w-36 rounded bg-gray-200" />
                <div className="h-3 w-48 rounded bg-gray-100" />
              </div>
              <div className="flex gap-1.5">
                <div className="h-5 w-24 rounded-full bg-gray-100" />
              </div>
              <div>
                <div className="h-5 w-16 rounded-full bg-gray-100" />
              </div>
              <div>
                <div className="h-9 w-36 rounded-md bg-gray-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}