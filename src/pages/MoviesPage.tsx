import MediaFilterCatalog, { type GenreOption, type FilterOption } from '@/components/catalog/MediaFilterCatalog'
import { useSEO } from '@/hooks/useSEO'

const MOVIE_GENRES: GenreOption[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
]

const MOVIE_TYPE_OPTIONS: FilterOption[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'popular', label: 'Popular' },
  { id: 'top_rated', label: 'Top Rated' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'now_playing', label: 'Now Playing' },
]

export default function MoviesPage() {
  useSEO({
    title: 'Watch HD Movies Online — Free Movies Catalog | Cineverse',
    description:
      'Explore thousands of movies on Cineverse. Filter by Action, Sci-Fi, Drama, Horror, Comedy, and discover top-rated & upcoming cinematic releases in HD.',
    keywords:
      'watch movies online, popular movies, top rated films, new movies 2026, cinema streaming, cineverse movies',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Movies Catalog – Cineverse',
      description: 'Stream popular, trending, and top-rated movies in HD.',
      url: 'https://cineverse.hiotaku.in/movies',
    },
  })

  return (
    <main className="min-h-screen bg-[#141414] pt-20 sm:pt-24 md:pt-28 pb-24">
      <MediaFilterCatalog
        mediaType="movie"
        genres={MOVIE_GENRES}
        typeOptions={MOVIE_TYPE_OPTIONS}
        defaultType="discover"
        pageTitle="Movies"
      />
    </main>
  )
}
