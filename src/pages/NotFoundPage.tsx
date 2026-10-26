import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <h1 className="text-6xl font-bold">404</h1>
      <p className="text-xl text-gray-400">Page not found</p>
      <Link to="/" className="text-indigo-400 hover:underline">
        Go home
      </Link>
    </div>
  )
}
