import { motion } from 'framer-motion'

/** Full-screen loading state for the app */
export function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#141414]">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center gap-4"
      >
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-[#3B82F6]/20" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#3B82F6] animate-spin" />
        </div>
        <p className="text-xs text-[#808080] font-medium tracking-wide">LOADING...</p>
      </motion.div>
    </div>
  )
}

/** Skeleton shimmer for hero section */
export function HeroSkeleton() {
  return (
    <div className="relative w-full h-screen min-h-[640px] bg-[#1a1a1a] animate-pulse">
      <div className="absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-[#141414] to-transparent" />
      <div className="absolute inset-0 flex flex-col justify-end px-8 sm:px-12 md:px-16 lg:px-20 xl:px-24 pb-28 sm:pb-36 md:pb-40 max-w-xl space-y-4">
        <div className="h-4 w-40 rounded bg-white/10" />
        <div className="h-14 w-3/4 rounded bg-white/10" />
        <div className="h-4 w-full rounded bg-white/10" />
        <div className="h-4 w-2/3 rounded bg-white/10" />
        <div className="flex gap-3 pt-3">
          <div className="h-10 w-28 rounded bg-white/20" />
          <div className="h-10 w-32 rounded bg-white/10" />
        </div>
      </div>
    </div>
  )
}

/** Skeleton shimmer for a content row */
export function ContentRowSkeleton() {
  return (
    <div className="my-6 px-4 sm:px-8 md:px-12 lg:px-16">
      <div className="h-6 w-48 rounded bg-white/10 mb-3 animate-pulse" />
      <div className="flex gap-2 sm:gap-2.5 md:gap-3 overflow-hidden py-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="shrink-0 w-[120px] sm:w-[160px] md:w-[190px] lg:w-[215px]">
            <div className="aspect-[2/3] rounded-md bg-white/10 animate-pulse" />
            <div className="mt-2 space-y-1">
              <div className="h-3.5 w-3/4 rounded bg-white/10 animate-pulse" />
              <div className="h-3 w-1/3 rounded bg-white/5 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Skeleton shimmer for detail page */
export function DetailSkeleton() {
  return (
    <div className="min-h-screen bg-[#141414] animate-pulse">
      {/* Hero Skeleton */}
      <div className="relative w-full h-[70vh] min-h-[500px] bg-[#1a1a1a]">
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/70 to-transparent" />
        <div className="absolute bottom-12 left-0 right-0 px-6 sm:px-12 md:px-16 lg:px-20 max-w-2xl space-y-4">
          <div className="h-14 sm:h-20 w-3/4 bg-white/10 rounded-xl" />
          <div className="h-4 w-1/2 bg-white/10 rounded" />
          <div className="flex gap-3">
            <div className="h-4 w-20 bg-white/10 rounded" />
            <div className="h-4 w-16 bg-white/10 rounded" />
            <div className="h-4 w-16 bg-white/10 rounded" />
          </div>
          <div className="flex gap-4 pt-2">
            <div className="h-11 w-32 bg-white/20 rounded-lg" />
            <div className="h-11 w-36 bg-white/10 rounded-lg" />
            <div className="h-11 w-11 bg-white/10 rounded-full" />
          </div>
        </div>
      </div>

      {/* Body Skeleton */}
      <div className="max-w-7xl mx-auto px-6 sm:px-12 md:px-16 lg:px-20 py-8 space-y-8">
        <div className="flex gap-6 border-b border-white/10 pb-3">
          <div className="h-5 w-24 bg-white/10 rounded" />
          <div className="h-5 w-24 bg-white/10 rounded" />
          <div className="h-5 w-24 bg-white/10 rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-6 w-36 bg-white/10 rounded" />
            <div className="h-4 w-full bg-white/5 rounded" />
            <div className="h-4 w-full bg-white/5 rounded" />
            <div className="h-4 w-3/4 bg-white/5 rounded" />
          </div>
          <div className="h-64 bg-white/5 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
