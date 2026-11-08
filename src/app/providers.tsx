import type { ReactNode } from 'react'

interface ProvidersProps {
  children: ReactNode
}

/**
 * Wrap the application with global providers (theme, auth, query client, etc.).
 * Add new providers here as the application grows.
 */
export default function Providers({ children }: ProvidersProps) {
  return <>{children}</>
}
