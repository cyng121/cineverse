// ──────────────────────────────────────────────────────────────
// Curated Movie & Anime GIF Presets for Fast Cineverse Reactions
// ──────────────────────────────────────────────────────────────

export interface GifItem {
  id: string
  title: string
  category: 'popcorn' | 'hype' | 'shock' | 'funny' | 'applause' | 'anime'
  url: string
}

export const CURATED_COMMUNITY_GIFS: GifItem[] = [
  // Popcorn / Watching
  {
    id: 'popcorn-1',
    title: 'Michael Jackson Eating Popcorn',
    category: 'popcorn',
    url: 'https://media.giphy.com/media/gl0mkIZOW6Nwc/giphy.gif',
  },
  {
    id: 'popcorn-2',
    title: 'Stephen Colbert Popcorn Ready',
    category: 'popcorn',
    url: 'https://media.giphy.com/media/2UvAUplPi4ESnKa3W0/giphy.gif',
  },
  {
    id: 'popcorn-3',
    title: 'Minion Eating Popcorn',
    category: 'popcorn',
    url: 'https://media.giphy.com/media/13cptIwW9bgzk6UVyr/giphy.gif',
  },

  // Hype & Mind Blown
  {
    id: 'hype-1',
    title: 'Mind Blown Galaxy',
    category: 'shock',
    url: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
  },
  {
    id: 'hype-2',
    title: 'Spider-Man Pointing Meme',
    category: 'funny',
    url: 'https://media.giphy.com/media/l36kU7o9BPzkVV5iE/giphy.gif',
  },
  {
    id: 'hype-3',
    title: 'Leonardo DiCaprio Toast / Cheers',
    category: 'applause',
    url: 'https://media.giphy.com/media/GCLlQnV7dXZ2E/giphy.gif',
  },
  {
    id: 'hype-4',
    title: 'Marvel Avengers Assembled Hype',
    category: 'hype',
    url: 'https://media.giphy.com/media/3oxHQpJKupQXsmU1JS/giphy.gif',
  },

  // Anime reactions
  {
    id: 'anime-1',
    title: 'Jujutsu Kaisen Gojo Satoru Smirk',
    category: 'anime',
    url: 'https://media.giphy.com/media/dyjrpqaUVqCELGuQVr/giphy.gif',
  },
  {
    id: 'anime-2',
    title: 'Demon Slayer Tanjiro Shocked',
    category: 'anime',
    url: 'https://media.giphy.com/media/Qkcc1tV1ESqstzx03P/giphy.gif',
  },
  {
    id: 'anime-3',
    title: 'Anya Forger Heh Smug Face',
    category: 'anime',
    url: 'https://media.giphy.com/media/FWAcpJsFT9mVRv0eJz/giphy.gif',
  },
  {
    id: 'anime-4',
    title: 'Naruto Epic Thumbs Up',
    category: 'anime',
    url: 'https://media.giphy.com/media/11ISwbg5jUhTxAc/giphy.gif',
  },

  // Funny & Laughing
  {
    id: 'funny-1',
    title: 'Ryan Gosling Laughing Interlinked',
    category: 'funny',
    url: 'https://media.giphy.com/media/3o7TKy789yE7FkP3xK/giphy.gif',
  },
  {
    id: 'funny-2',
    title: 'Captain America I Understood That Reference',
    category: 'funny',
    url: 'https://media.giphy.com/media/tnYri4n2Frnig/giphy.gif',
  },
  {
    id: 'applause-1',
    title: 'Joker Standing Ovation Clap',
    category: 'applause',
    url: 'https://media.giphy.com/media/A7ZbCuv0fJ0POGucwF/giphy.gif',
  },
]
