import MediaFilterCatalog, { type GenreOption, type FilterOption } from '@/components/catalog/MediaFilterCatalog'
import { useSEO } from '@/hooks/useSEO'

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
  useSEO({
    title: 'Watch Anime Online Free — Stream Subbed & Dubbed Anime | Cineverse',
    description:
      'Stream top anime series and movies online in HD on Cineverse. Shonen, Action, Fantasy, Sci-Fi, Romance, and slice-of-life anime with English subs and dubs.',
    keywords:
      'watch anime online, free anime streaming, stream anime hd, anime subbed dubbed, popular anime series, cineverse anime',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Anime Hub – Cineverse',
      description: 'Stream popular, trending, and top-rated anime series and movies in HD.',
      url: 'https://cineverse.hiotaku.in/anime',
    },
  })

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
