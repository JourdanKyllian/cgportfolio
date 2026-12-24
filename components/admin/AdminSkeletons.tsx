export function AdminGridPageSkeleton({
  variant = "simple",
  cards = 6,
  showFilterTabs = false,
}: {
  variant?: "simple" | "media" | "service" | "partner";
  cards?: number;
  showFilterTabs?: boolean;
}) {
  return (
    <div className="w-full animate-pulse space-y-5">
      {/* Header */}
      <header className="flex flex-col justify-between gap-3 border-b border-cg-shellstone pb-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="h-2.5 w-24 bg-cg-sapphire/25" />
          <div className="flex items-baseline gap-3">
            <div className="h-8 w-40 bg-cg-shellstone/70" />
            <div className="h-3.5 w-24 bg-cg-shellstone/50" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="h-9 w-full border border-cg-shellstone bg-cg-white sm:w-60" />
          {showFilterTabs && (
            <div className="h-9 w-48 border border-cg-shellstone bg-cg-white" />
          )}
          <div className="h-9 w-28 bg-cg-royale/25" />
        </div>
      </header>

      {/* Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="border border-cg-shellstone bg-cg-white p-4"
          >
            {variant === "media" ? (
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="h-16 w-22 shrink-0 bg-cg-shellstone/60" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex gap-1.5">
                      <div className="h-4 w-14 bg-cg-swan" />
                      <div className="h-4 w-12 bg-cg-shellstone/40" />
                    </div>
                    <div className="h-4 w-4/5 bg-cg-shellstone/70" />
                    <div className="h-3 w-2/3 bg-cg-shellstone/45" />
                  </div>
                </div>
                <div className="flex justify-end gap-1.5 border-t border-cg-shellstone/60 pt-2.5">
                  <div className="h-8 w-20 bg-cg-swan" />
                  <div className="h-8 w-16 bg-cg-royale/20" />
                  <div className="h-8 w-8 bg-cg-shellstone/40" />
                </div>
              </div>
            ) : variant === "partner" ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="h-11 w-14 shrink-0 border border-cg-shellstone/70 bg-cg-swan" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-28 bg-cg-shellstone/70" />
                      <div className="h-3.5 w-12 bg-cg-swan" />
                    </div>
                    <div className="h-3 w-36 bg-cg-shellstone/45" />
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <div className="h-8 w-8 border border-cg-shellstone bg-cg-swan/60" />
                  <div className="h-8 w-8 border border-cg-shellstone bg-cg-swan/60" />
                </div>
              </div>
            ) : variant === "service" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3.5 w-6 bg-cg-royale/25" />
                    <div className="h-3.5 w-12 bg-cg-swan" />
                  </div>
                  <div className="flex gap-1.5">
                    <div className="h-7 w-7 border border-cg-shellstone bg-cg-swan/60" />
                    <div className="h-7 w-7 border border-cg-shellstone bg-cg-swan/60" />
                  </div>
                </div>
                <div className="h-4 w-3/4 bg-cg-shellstone/70" />
                <div className="h-3 w-full bg-cg-shellstone/45" />
                <div className="h-2.5 w-24 bg-cg-shellstone/40" />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-24 bg-cg-shellstone/70" />
                    <div className="h-4 w-16 bg-cg-swan" />
                  </div>
                  <div className="h-3 w-20 bg-cg-shellstone/45" />
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <div className="h-8 w-8 border border-cg-shellstone bg-cg-swan/60" />
                  <div className="h-8 w-8 border border-cg-shellstone bg-cg-swan/60" />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminProjectEditorSkeleton() {
  return (
    <div className="-m-5 flex h-[calc(100vh-4.5rem)] animate-pulse flex-col overflow-hidden p-5 sm:-m-8 sm:p-6 lg:-m-10 lg:h-screen lg:p-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-cg-shellstone pb-3.5">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 border border-cg-shellstone bg-cg-white" />
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-20 bg-cg-shellstone/50" />
              <div className="h-3.5 w-14 bg-cg-swan" />
            </div>
            <div className="h-5 w-48 bg-cg-shellstone/70 sm:w-64" />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="h-9 w-80 border border-cg-shellstone bg-cg-white" />
          <div className="h-9 w-28 bg-cg-royale/25" />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-5 border border-cg-shellstone bg-cg-white p-5 sm:p-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="h-2.5 w-28 bg-cg-royale/20" />
              <div className="h-11 w-full bg-cg-swan" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="h-2.5 w-24 bg-cg-shellstone/50" />
                <div className="h-10 w-full bg-cg-swan" />
              </div>
              <div className="space-y-2">
                <div className="h-2.5 w-20 bg-cg-shellstone/50" />
                <div className="h-10 w-full bg-cg-swan" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="h-2.5 w-16 bg-cg-shellstone/50" />
                <div className="h-10 w-full bg-cg-swan" />
              </div>
              <div className="space-y-2">
                <div className="h-2.5 w-24 bg-cg-shellstone/50" />
                <div className="h-10 w-full bg-cg-swan" />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-cg-shellstone pt-4">
            <div className="space-y-1.5">
              <div className="h-3 w-40 bg-cg-shellstone/60" />
              <div className="h-2.5 w-56 bg-cg-shellstone/40" />
            </div>
            <div className="h-8 w-32 bg-cg-swan" />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-cg-shellstone pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div className="space-y-2">
            <div className="h-2.5 w-40 bg-cg-royale/20" />
            <div className="aspect-[16/10] w-full bg-cg-swan" />
          </div>
          <div className="space-y-2">
            <div className="h-10 w-full bg-cg-royale/25" />
            <div className="h-9 w-full bg-cg-swan" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminConfigSkeleton() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-5">
      <div className="space-y-2">
        <div className="h-2.5 w-28 bg-cg-sapphire/25" />
        <div className="h-8 w-56 bg-cg-shellstone/70" />
      </div>
      <div className="flex gap-2 border-b border-cg-shellstone pb-3">
        <div className="h-9 w-40 bg-cg-royale/25" />
        <div className="h-9 w-36 bg-cg-white border border-cg-shellstone" />
        <div className="h-9 w-36 bg-cg-white border border-cg-shellstone" />
      </div>
      <div className="space-y-4 border border-cg-shellstone bg-cg-white p-6">
        <div className="h-44 w-full bg-cg-swan" />
        <div className="h-10 w-48 bg-cg-royale/25" />
      </div>
    </div>
  );
}

export function AdminListPageSkeleton({ showKpis = false }: { showKpis?: boolean }) {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="h-2.5 w-24 bg-cg-royale/25" />
          <div className="h-8 w-44 bg-cg-shellstone/70" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 bg-cg-white border border-cg-shellstone" />
          <div className="h-9 w-28 bg-cg-white border border-cg-shellstone" />
          <div className="h-9 w-32 bg-cg-royale/25" />
        </div>
      </div>

      {showKpis && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className={`border p-5 ${
                i === 3
                  ? "border-cg-royale/30 bg-cg-royale/15"
                  : "border-cg-shellstone bg-cg-white"
              }`}
            >
              <div className="h-2.5 w-24 bg-cg-shellstone/60" />
              <div className="mt-3 h-7 w-28 bg-cg-shellstone/70" />
            </div>
          ))}
        </div>
      )}

      <div className="divide-y divide-cg-shellstone border border-cg-shellstone bg-cg-white">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 p-4">
            <div className="space-y-2">
              <div className="h-3.5 w-48 bg-cg-shellstone/70" />
              <div className="h-3 w-72 bg-cg-shellstone/45" />
            </div>
            <div className="h-6 w-20 bg-cg-swan" />
          </div>
        ))}
      </div>
    </div>
  );
}
