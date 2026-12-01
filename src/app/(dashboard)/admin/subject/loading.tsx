export default function SubjectsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-md bg-gray-200" />
        <div className="h-4 w-96 rounded-md bg-gray-100" />
      </div>

      {/* Top Full-Width Create Subject Bar Skeleton */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="h-10 flex-1 rounded-md bg-gray-100" />
          <div className="h-10 w-36 rounded-md bg-gray-200" />
        </div>
      </div>

      {/* Search, Filter & View Toggle Bar Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="h-9 w-64 rounded-md bg-gray-100" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-40 rounded-md bg-gray-100" />
          <div className="h-9 w-24 rounded-md bg-gray-100" />
        </div>
      </div>

      {/* Uniform Subject Grid Skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div
            key={n}
            className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-gray-200" />
                <div className="space-y-1.5">
                  <div className="h-4 w-32 rounded bg-gray-200" />
                  <div className="h-3 w-20 rounded bg-gray-100" />
                </div>
              </div>
              <div className="h-7 w-14 rounded bg-gray-100" />
            </div>
            <div className="h-9 w-full rounded-md bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}