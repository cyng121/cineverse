import MediaFilterCatalog, { type GenreOption, type FilterOption } from '@/components/catalog/MediaFilterCatalog'
import { useSEO } from '@/hooks/useSEO'

const TV_GENRES: GenreOption[] = [
  { id: 10759, name: 'Action & Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 10762, name: 'Kids' },
  { id: 9648, name: 'Mystery' },
  { id: 10764, name: 'Reality' },
  { id: 10765, name: 'Sci-Fi & Fantasy' },
  { id: 10768, name: 'War & Politics' },
  { id: 37, name: 'Western' },
]

const TV_TYPE_OPTIONS: FilterOption[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'popular', label: 'Popular' },
  { id: 'top_rated', label: 'Top Rated' },
  { id: 'trending', label: 'Trending' },
  { id: 'airing_today', label: 'Airing Today' },
]

export default function TVShowsPage() {
  useSEO({
    title: 'Watch TV Shows & Series Online Free in HD | Cineverse',
    description:
      'Stream full TV shows, drama series, comedies, and sci-fi sagas in high definition on Cineverse. Track seasons, binge episodes, and discover hit television.',
    keywords:
      'watch tv shows online, stream tv series free, popular television series, binge series hd, cineverse tv shows',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'TV Shows & Series – Cineverse',
      description: 'Stream popular, trending, and top-rated television shows in HD.',
      url: 'https://cineverse.hiotaku.in/tv',
    },
  })

  return (
    <main className="min-h-screen bg-[#141414] pt-20 sm:pt-24 md:pt-28 pb-24">
      <MediaFilterCatalog
        mediaType="tv"
        genres={TV_GENRES}
        typeOptions={TV_TYPE_OPTIONS}
        defaultType="discover"
        pageTitle="TV Shows"
      />
    </main>
  )
}
