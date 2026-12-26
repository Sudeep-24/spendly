import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-[var(--bg-elevated)]',
        className
      )}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Skeleton className="h-44 rounded-[20px] xl:col-span-2" />
        <Skeleton className="h-44 rounded-[20px]" />
        <Skeleton className="h-44 rounded-[20px]" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Skeleton className="h-80 rounded-[20px] xl:col-span-2" />
        <Skeleton className="h-80 rounded-[20px]" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Skeleton className="h-72 rounded-[20px] xl:col-span-2" />
        <Skeleton className="h-72 rounded-[20px]" />
      </div>
    </div>
  );
}
