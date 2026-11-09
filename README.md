# Cineverse

A premium movie and TV streaming discovery platform built with React, TypeScript, and Vite.

## Technology Stack

| Layer          | Technology                          |
| -------------- | ----------------------------------- |
| Framework      | React 19                            |
| Language       | TypeScript 6                        |
| Build Tool     | Vite 8                              |
| Styling        | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Routing        | React Router DOM v7                 |
| Animations     | Framer Motion                       |
| Icons          | Lucide React                        |
| API Source     | TMDB (The Movie Database)           |
| Auth & DB      | Supabase (planned)                  |

## Getting Started

### Prerequisites

- **Node.js** ≥ 20
- **npm** ≥ 10

### Installation

```bash
git clone <repository-url>
cd cineverse
npm install
```

### Environment Variables 

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

| Variable                        | Description                                  |
| ------------------------------- | -------------------------------------------- |
| `VITE_TMDB_API_KEY`             | TMDB v3 API key                              |
| `VITE_TMDB_READ_ACCESS_TOKEN`   | TMDB v4 read access token                    |
| `VITE_SUPABASE_URL`             | Supabase project URL                         |
| `VITE_SUPABASE_ANON_KEY`        | Supabase anonymous/public key                |

> **⚠️ Security Notice:** All `VITE_` prefixed variables are embedded into the
> client bundle at build time and are **visible to anyone** who inspects the
> browser source. **Never** place private server secrets (database passwords,
> admin tokens, service-role keys, etc.) in `VITE_` variables. Any privileged
> operations must go through a trusted backend.

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

## Project Structure

```text
cineverse/
├── public/                     # Static assets served as-is
│   ├── images/
│   ├── icons/
│   └── placeholders/
│
├── src/
│   ├── app/                    # Application shell
│   │   ├── App.tsx             # Root component
│   │   ├── router.tsx          # Route definitions
│   │   └── providers.tsx       # Global provider composition
│   │
│   ├── assets/                 # Imported assets (processed by Vite)
│   │   ├── images/
│   │   ├── icons/
│   │   └── fonts/
│   │
│   ├── components/             # Reusable UI components
│   │   ├── common/             # Buttons, inputs, cards, modals
│   │   ├── layout/             # RootLayout, Header, Footer, Sidebar
│   │   ├── navigation/         # Navbar, mobile menu, breadcrumbs
│   │   ├── hero/               # Hero banner sections
│   │   ├── movie/              # Movie-specific components
│   │   ├── tv/                 # TV show-specific components
│   │   ├── carousel/           # Content carousels and sliders
│   │   ├── search/             # Search bar, results, filters
│   │   ├── player/             # Video player and embed wrapper
│   │   ├── watchlist/          # Watchlist UI components
│   │   ├── profile/            # User profile components
│   │   └── feedback/           # Toasts, loaders, error boundaries
│   │
│   ├── pages/                  # Route-level page components
│   ├── services/               # External API and data services
│   │   ├── api/                # HTTP client and base config
│   │   ├── movies/             # TMDB movie endpoints
│   │   ├── tv/                 # TMDB TV endpoints
│   │   ├── search/             # TMDB search endpoints
│   │   ├── auth/               # Authentication service
│   │   ├── database/           # Supabase data operations
│   │   └── providers/          # Streaming provider registry
│   │
│   ├── hooks/                  # Custom React hooks
│   ├── context/                # React context definitions
│   ├── store/                  # Global state management
│   ├── types/                  # TypeScript type definitions
│   ├── utils/                  # Utility / helper functions
│   ├── constants/              # Application-wide constants
│   ├── config/                 # Runtime configuration
│   ├── data/                   # Static data and mappings
│   ├── styles/                 # Global stylesheets
│   │   └── globals.css         # Tailwind CSS entry point
│   └── lib/                    # Third-party library wrappers
│
├── docs/                       # Project documentation
├── scripts/                    # Build and utility scripts
├── .env.example                # Environment variable template
├── index.html                  # Vite HTML entry point
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript project references
├── tsconfig.app.json           # App-level TS config
└── package.json                # Dependencies and scripts
```

## Planned Development Stages

1. **Foundation** ✅ — Project structure, routing, Tailwind CSS, type definitions, service stubs.
2. **Design System** — Color palette, typography, reusable UI primitives, dark theme.
3. **Navigation & Layout** — Responsive navbar, footer, sidebar, mobile menu.
4. **TMDB Integration** — API client, movie/TV data fetching, image utilities.
5. **Home Page** — Hero banner, trending carousels, genre sections.
6. **Browse & Search** — Movies page, TV page, trending page, search with filters.
7. **Detail Pages** — Movie and TV show detail views with trailers, cast, and similar content.
8. **Video Player** — Embed player integration via provider registry.
9. **Authentication** — Supabase Auth (sign up, sign in, OAuth).
10. **User Features** — Watchlist, watch history, user profile, settings.
11. **Polish** — Animations, transitions, loading states, error handling, SEO.
12. **Performance** — Code splitting, lazy loading, image optimization, Lighthouse audit.

## Scripts

| Command            | Description                        |
| ------------------ | ---------------------------------- |
| `npm run dev`      | Start Vite development server      |
| `npm run build`    | Type-check and build for production|
| `npm run preview`  | Preview the production build       |
| `npm run lint`     | Run OxLint                         |

## License

This project is private and not licensed for redistribution.
