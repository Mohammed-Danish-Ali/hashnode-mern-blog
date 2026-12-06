export function PostCardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 border-b border-slate-200 py-8 sm:grid-cols-12 dark:border-slate-800">
      <div className="space-y-3 sm:col-span-8">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-44 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-6 w-11/12 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="flex gap-3 pt-1">
          <div className="h-3.5 w-14 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
      <div className="sm:col-span-4">
        <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}
