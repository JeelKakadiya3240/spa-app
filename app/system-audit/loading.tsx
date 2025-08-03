export default function SystemAuditLoading() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-8 bg-gray-200 rounded w-64 mb-2 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-96 animate-pulse"></div>
        </div>
        <div className="h-10 bg-gray-200 rounded w-32 animate-pulse"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg border">
          <div className="h-4 bg-gray-200 rounded w-20 mb-2 animate-pulse"></div>
          <div className="h-8 bg-gray-200 rounded w-12 mb-2 animate-pulse"></div>
          <div className="h-3 bg-gray-200 rounded w-32 animate-pulse"></div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="h-4 bg-gray-200 rounded w-16 mb-2 animate-pulse"></div>
          <div className="h-8 bg-gray-200 rounded w-12 mb-2 animate-pulse"></div>
          <div className="h-3 bg-gray-200 rounded w-24 animate-pulse"></div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="h-4 bg-gray-200 rounded w-14 mb-2 animate-pulse"></div>
          <div className="h-8 bg-gray-200 rounded w-8 mb-2 animate-pulse"></div>
          <div className="h-3 bg-gray-200 rounded w-20 animate-pulse"></div>
        </div>
      </div>

      <div className="bg-white rounded-lg border">
        <div className="flex border-b">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex-1 p-4">
              <div className="h-6 bg-gray-200 rounded w-8 mx-auto animate-pulse"></div>
            </div>
          ))}
        </div>

        <div className="p-6 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="h-5 bg-gray-200 rounded w-48 animate-pulse"></div>
                <div className="flex gap-2">
                  <div className="h-6 bg-gray-200 rounded w-12 animate-pulse"></div>
                  <div className="h-6 bg-gray-200 rounded w-16 animate-pulse"></div>
                </div>
              </div>
              <div className="h-4 bg-gray-200 rounded w-64 mb-3 animate-pulse"></div>
              <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
