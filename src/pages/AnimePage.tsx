import MediaFilterCatalog, { type GenreOption, type FilterOption } from '@/components/catalog/MediaFilterCatalog'

const ANIME_GENRES: GenreOption[] = [
  { id: 10759, name: 'Action & Adventure' },
  { id: 10765, name: 'Sci-Fi & Fantasy' },
  { id: 35, name: 'Comedy' },
  { id: 18, name: 'Drama' },
  { id: 9648, name: 'Mystery & Psychological' },
]

const ANIME_TYPE_OPTIONS: FilterOption[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'popular', label: 'Popular' },
  { id: 'top_rated', label: 'Top Rated' },
]

export default function AnimePage() {
  return (
    <main className="min-h-screen bg-[#141414] pt-20 sm:pt-24 md:pt-28 pb-24">
      <MediaFilterCatalog
        mediaType="tv"
        genres={ANIME_GENRES}
        typeOptions={ANIME_TYPE_OPTIONS}
        defaultType="discover"
        pageTitle="Anime"
        isAnime={true}
      />
    </main>
  )
}
