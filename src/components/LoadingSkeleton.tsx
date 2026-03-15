function Bone({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-surface-700/50 animate-pulse rounded-xl ${className}`} />
  );
}

export default function LoadingSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in">
      {/* Wallet header */}
      <div className="glass rounded-2xl p-6 flex items-center gap-4">
        <Bone className="w-14 h-14 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Bone className="h-5 w-48" />
          <Bone className="h-3 w-64" />
        </div>
        <Bone className="h-8 w-28" />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="glass rounded-2xl p-5 space-y-2">
            <Bone className="h-3 w-24" />
            <Bone className="h-6 w-32" />
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-2xl p-5">
          <Bone className="h-4 w-40 mb-4" />
          <Bone className="h-48 w-full" />
        </div>
        <div className="glass rounded-2xl p-5">
          <Bone className="h-4 w-32 mb-4" />
          <Bone className="h-48 w-full" />
        </div>
      </div>

      {/* Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5 flex justify-between">
          <Bone className="h-5 w-32" />
          <Bone className="h-7 w-36" />
        </div>
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-3.5 border-b border-white/[0.03]">
            <Bone className="w-8 h-8 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Bone className="h-3.5 w-16" />
              <Bone className="h-2.5 w-24" />
            </div>
            <Bone className="h-3.5 w-20" />
            <Bone className="h-5 w-14 rounded-full" />
            <Bone className="h-3.5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
