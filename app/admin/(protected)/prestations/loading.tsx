export default function PrestationsLoading() {
  return (
    <div className="w-full animate-pulse space-y-5">
      <header className="flex flex-col justify-between gap-3 border-b border-cg-shellstone pb-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="h-2.5 w-36 bg-cg-sapphire/25" />
          <div className="h-8 w-44 bg-cg-shellstone/70" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 border border-cg-shellstone bg-cg-white" />
          <div className="h-9 w-44 bg-cg-royale/25" />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <div className="divide-y divide-cg-shellstone border border-cg-shellstone bg-cg-white">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="grid grid-cols-12 items-center gap-3 p-4">
                <div className="col-span-4 flex items-center gap-3">
                  <div className="h-9 w-9 bg-cg-swan" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-3/4 bg-cg-shellstone/70" />
                    <div className="h-2.5 w-1/2 bg-cg-shellstone/45" />
                  </div>
                </div>
                <div className="col-span-7 grid grid-cols-4 gap-2">
                  {Array.from({ length: 4 }).map((__, j) => (
                    <div key={j} className="h-8 bg-cg-swan" />
                  ))}
                </div>
                <div className="col-span-1 flex justify-end">
                  <div className="h-5 w-10 bg-cg-shellstone/60" />
                </div>
              </div>
            ))}
          </div>
          <div className="h-36 border border-cg-shellstone bg-cg-white p-4" />
        </div>

        <div className="h-80 border border-cg-royale/30 bg-cg-royale/15 p-5 xl:col-span-4" />
      </div>
    </div>
  );
}
