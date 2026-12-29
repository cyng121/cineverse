import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import RootLayout from '@/components/layout/RootLayout'
import ScrollToTopLayout from '@/components/layout/ScrollToTopLayout'
import { PageLoader } from '@/components/feedback/Skeletons'

// Code-split page routes for optimal initial bundle size and rapid Time-To-Interactive
const HomePage = lazy(() => import('@/pages/HomePage'))
const MoviesPage = lazy(() => import('@/pages/MoviesPage'))
const MovieDetailsPage = lazy(() => import('@/pages/MovieDetailsPage'))
const TVShowsPage = lazy(() => import('@/pages/TVShowsPage'))
const TVDetailsPage = lazy(() => import('@/pages/TVDetailsPage'))
const AnimePage = lazy(() => import('@/pages/AnimePage'))
const TrendingPage = lazy(() => import('@/pages/TrendingPage'))
const SearchPage = lazy(() => import('@/pages/SearchPage'))
const WatchPage = lazy(() => import('@/pages/WatchPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const AuthPage = lazy(() => import('@/pages/AuthPage'))
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'))
const FeedbackPage = lazy(() => import('@/pages/FeedbackPage'))

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>
}

export const router = createBrowserRouter([
  {
    element: <ScrollToTopLayout />,
    children: [
      {
        path: '/auth',
        element: (
          <SuspenseWrapper>
            <AuthPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: '/login',
        element: (
          <SuspenseWrapper>
            <AuthPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: '/',
        element: <RootLayout />,
        children: [
          { index: true, element: <SuspenseWrapper><HomePage /></SuspenseWrapper> },
          { path: 'movies', element: <SuspenseWrapper><MoviesPage /></SuspenseWrapper> },
          { path: 'movies/:id', element: <SuspenseWrapper><MovieDetailsPage /></SuspenseWrapper> },
          { path: 'tv', element: <SuspenseWrapper><TVShowsPage /></SuspenseWrapper> },
          { path: 'tv/:id', element: <SuspenseWrapper><TVDetailsPage /></SuspenseWrapper> },
          { path: 'anime', element: <SuspenseWrapper><AnimePage /></SuspenseWrapper> },
          { path: 'anime/:id', element: <SuspenseWrapper><TVDetailsPage isAnimeRoute /></SuspenseWrapper> },
          { path: 'trending', element: <SuspenseWrapper><TrendingPage /></SuspenseWrapper> },
          { path: 'search', element: <SuspenseWrapper><SearchPage /></SuspenseWrapper> },
          { path: 'watch/:type/:id', element: <SuspenseWrapper><WatchPage /></SuspenseWrapper> },
          { path: 'profile', element: <SuspenseWrapper><ProfilePage /></SuspenseWrapper> },
          { path: 'notifications', element: <SuspenseWrapper><NotificationsPage /></SuspenseWrapper> },
          { path: 'feedback', element: <SuspenseWrapper><FeedbackPage /></SuspenseWrapper> },
          { path: '*', element: <SuspenseWrapper><NotFoundPage /></SuspenseWrapper> },
        ],
      },
    ],
  },
])