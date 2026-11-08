import { useEffect } from 'react'

export interface SEOProps {
  title?: string
  description?: string
  keywords?: string
  image?: string
  type?: 'website' | 'video.movie' | 'video.tv_show' | 'article'
  canonical?: string
  noindex?: boolean
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>
}

const DEFAULT_TITLE = 'Cineverse – Watch Free Movies, TV Shows & Anime in HD'
const DEFAULT_DESCRIPTION =
  'Stream trending movies, hit TV series, and popular anime in HD on Cineverse. Track your watchlist, discover new releases, and enjoy cinema anywhere.'
const DEFAULT_KEYWORDS =
  'watch movies online, free streaming, hd movies, tv shows online, anime streaming, watch series free, cinema online, cineverse streaming'
const DEFAULT_IMAGE = '/images/cineverse-icon.png'
const SITE_NAME = 'Cineverse'

function updateMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let element = document.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attr, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function updateLinkCanonical(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

function updateJsonLd(data?: Record<string, unknown> | Array<Record<string, unknown>>) {
  const existingScript = document.getElementById('cineverse-dynamic-jsonld')
  if (!data) {
    if (existingScript) existingScript.remove()
    return
  }

  const script = existingScript || document.createElement('script')
  script.id = 'cineverse-dynamic-jsonld'
  script.setAttribute('type', 'application/ld+json')
  script.textContent = JSON.stringify(data)
  if (!existingScript) {
    document.head.appendChild(script)
  }
}

export function useSEO({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  image = DEFAULT_IMAGE,
  type = 'website',
  canonical,
  noindex = false,
  jsonLd,
}: SEOProps) {
  useEffect(() => {
    // 1. Update Title
    const formattedTitle = title
      ? title.includes('Cineverse')
        ? title
        : `${title} | Cineverse`
      : DEFAULT_TITLE
    document.title = formattedTitle

    // 2. Canonical URL
    const canonicalUrl =
      canonical ||
      (typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://cineverse.hiotaku.in')
    updateLinkCanonical(canonicalUrl)

    // 3. Absolute image URL for OpenGraph/Twitter
    const absoluteImage =
      image.startsWith('http://') || image.startsWith('https://')
        ? image
        : `${typeof window !== 'undefined' ? window.location.origin : ''}${image.startsWith('/') ? '' : '/'}${image}`

    // 4. Standard Metadata
    updateMetaTag('meta[name="description"]', 'name', 'description', description)
    updateMetaTag('meta[name="keywords"]', 'name', 'keywords', keywords)
    updateMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    )

    // 5. OpenGraph Metadata
    updateMetaTag('meta[property="og:title"]', 'property', 'og:title', formattedTitle)
    updateMetaTag('meta[property="og:description"]', 'property', 'og:description', description)
    updateMetaTag('meta[property="og:image"]', 'property', 'og:image', absoluteImage)
    updateMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl)
    updateMetaTag('meta[property="og:type"]', 'property', 'og:type', type)
    updateMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', SITE_NAME)

    // 6. Twitter Metadata
    updateMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image')
    updateMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', formattedTitle)
    updateMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description)
    updateMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', absoluteImage)

    // 7. Dynamic JSON-LD Structured Data
    updateJsonLd(jsonLd)

    return () => {
      // Optional cleanup on unmount
      const dynamicScript = document.getElementById('cineverse-dynamic-jsonld')
      if (dynamicScript) dynamicScript.remove()
    }
  }, [title, description, keywords, image, type, canonical, noindex, jsonLd])
}
