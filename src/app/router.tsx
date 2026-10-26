import { createBrowserRouter } from 'react-router-dom'
import RootLayout from '@/components/layout/RootLayout'
import HomePage from '@/pages/HomePage'
import MoviesPage from '@/pages/MoviesPage'
import TVShowsPage from '@/pages/TVShowsPage'
import AnimePage from '@/pages/AnimePage'
import TrendingPage from '@/pages/TrendingPage'
import SearchPage from '@/pages/SearchPage'
import MovieDetailsPage from '@/pages/MovieDetailsPage'
import TVDetailsPage from '@/pages/TVDetailsPage'
import WatchPage from '@/pages/WatchPage'
import ProfilePage from '@/pages/ProfilePage'
import SettingsPage from '@/pages/SettingsPage'
import NotFoundPage from '@/pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'movies', element: <MoviesPage /> },
      { path: 'movies/:id', element: <MovieDetailsPage /> },
      { path: 'tv', element: <TVShowsPage /> },
      { path: 'tv/:id', element: <TVDetailsPage /> },
      { path: 'anime', element: <AnimePage /> },
      { path: 'trending', element: <TrendingPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'watch/:type/:id', element: <WatchPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
