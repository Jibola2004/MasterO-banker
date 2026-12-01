export default function OverallCurriculumLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-md bg-gray-200" />
        <div className="h-4 w-96 rounded-md bg-gray-100" />
      </div>

      {/* Filter & Search Bar Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="h-9 w-64 rounded-md bg-gray-100" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-44 rounded-md bg-gray-100" />
          <div className="h-9 w-28 rounded-md bg-gray-100" />
        </div>
      </div>

      {/* Subject Curriculum Cards Skeleton */}
      <div className="space-y-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-gray-200" />
                <div className="space-y-1.5">
                  <div className="h-5 w-40 rounded bg-gray-200" />
                  <div className="h-3.5 w-56 rounded bg-gray-100" />
                </div>
              </div>
              <div className="h-6 w-28 rounded-full bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}