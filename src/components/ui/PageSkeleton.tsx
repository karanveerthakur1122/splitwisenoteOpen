import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";

export const PageSkeleton = () => {
  return (
    <div className="min-h-screen glass-noise flex flex-col">
      {/* Header Skeleton */}
      <header className="sticky top-0 z-50 glass-elevated border-b border-border/40 px-4 md:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-6 w-32 hidden sm:block" />
        </div>
        <Skeleton className="h-10 w-full max-w-sm rounded-full mx-4" />
        <Skeleton className="h-9 w-9 rounded-full" />
      </header>

      {/* Main Content Skeleton */}
      <main className="flex-1 pt-6 px-4 md:px-6">
        {/* Create Note Input Skeleton */}
        <div className="max-w-2xl mx-auto mb-8">
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>

        {/* Grid Skeleton */}
        <motion.div
          className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="break-inside-avoid">
              <div className="glass-elevated rounded-xl p-4 space-y-3 h-40">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-3 w-2/3" />
                <div className="pt-2 flex gap-2">
                   <Skeleton className="h-4 w-12 rounded-full" />
                   <Skeleton className="h-4 w-16 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
};
