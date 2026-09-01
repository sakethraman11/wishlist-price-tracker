export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-cream-dark rounded-lg ${className}`} />
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white border border-line rounded-2xl p-6">
      <div className="flex justify-between items-start gap-3 mb-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-4 shrink-0" />
      </div>
      <Skeleton className="h-8 w-1/2 mb-2" />
      <Skeleton className="h-3 w-2/5 mb-4" />
      <Skeleton className="h-3 w-1/3 mb-4" />
      <div className="flex gap-2">
        <Skeleton className="h-8 flex-1" />
        <Skeleton className="h-8 w-10" />
      </div>
    </div>
  )
}
