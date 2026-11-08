// ──────────────────────────────────────────────────────────────
// Cineverse Chat Safety & Strict Anti-Toxicity Filter
// ──────────────────────────────────────────────────────────────

/**
 * Strict list of prohibited words, slurs, sexual explicit terms,
 * harassment terms, and severe profanity.
 */
const BANNED_TERMS = [
  // Profanity & Vulgarity
  'fuck',
  'fucking',
  'fucker',
  'fck',
  'fuk',
  'shit',
  'shitting',
  'shitty',
  'bitch',
  'bitches',
  'bitching',
  'asshole',
  'ass',
  'bastard',
  'dick',
  'dickhead',
  'pussy',
  'cunt',
  'cock',
  'cocksucker',
  'motherfucker',
  'blowjob',
  'whore',
  'slut',
  'twat',
  'wanker',
  'bollocks',
  'prick',
  'douche',
  'douchebag',
  // Slurs & Hate Speech
  'nigger',
  'nigga',
  'faggot',
  'fag',
  'retard',
  'retarded',
  'kike',
  'chink',
  'spic',
  'tranny',
  // Explicit / NSFW terms
  'porn',
  'porno',
  'hentai',
  'nsfw',
  'nude',
  'nudes',
  'naked',
  'sex',
  'sexy',
  'boobs',
  'tits',
  'penis',
  'vagina',
  'anal',
  'orgasm',
  'cum',
  'ejaculate',
  // Violence & Harassment
  'kys',
  'kill yourself',
  'die',
  'suicide',
]

/**
 * Common leetspeak substitutions to prevent evasion
 */
const LEET_MAP: Record<string, string> = {
  '@': 'a',
  '4': 'a',
  '8': 'b',
  '3': 'e',
  '1': 'i',
  '!': 'i',
  '|': 'i',
  '0': 'o',
  '5': 's',
  '$': 's',
  '7': 't',
  '+': 't',
  'v': 'u',
}

/**
 * Normalize text to detect obfuscated variations
 */
function normalizeText(text: string): string {
  let normalized = text.toLowerCase()

  // Replace common leetspeak characters
  for (const [leet, char] of Object.entries(LEET_MAP)) {
    normalized = normalized.replaceAll(leet, char)
  }

  // Remove repeated characters (e.g. "fuuuuck" -> "fuck")
  normalized = normalized.replace(/(.)\1{2,}/g, '$1$1')

  return normalized
}

export interface SafetyCheckResult {
  isClean: boolean
  flaggedWord?: string
  censoredText: string
  reason?: string
}

/**
 * Checks if a given text contains any banned words or harmful speech.
 */
export function checkMessageSafety(text: string): SafetyCheckResult {
  if (!text || !text.trim()) {
    return { isClean: true, censoredText: text }
  }

  const normalized = normalizeText(text)
  let censored = text
  let isClean = true
  let firstFlaggedWord: string | undefined

  for (const term of BANNED_TERMS) {
    // Exact word boundary regex
    const regex = new RegExp(`\\b${term}\\b`, 'gi')
    
    // Check normalized
    if (regex.test(normalized) || regex.test(text.toLowerCase())) {
      isClean = false
      if (!firstFlaggedWord) {
        firstFlaggedWord = term
      }
      
      // Replace with asterisks of same length
      censored = censored.replace(new RegExp(`\\b${term}\\b`, 'gi'), '*'.repeat(term.length))
    }
  }

  // Also check for phrases like "kill yourself"
  if (normalized.includes('kill yourself') || normalized.includes('kys')) {
    isClean = false
    firstFlaggedWord = 'harassment phrase'
    censored = censored.replace(/kill yourself/gi, '***').replace(/kys/gi, '***')
  }

  return {
    isClean,
    flaggedWord: firstFlaggedWord,
    censoredText: censored,
    reason: isClean
      ? undefined
      : 'Message contains prohibited language. Cineverse enforces a family-friendly, respectful community space.',
  }
}

/**
 * Fast censor utility
 */
export function censorBadWords(text: string): string {
  return checkMessageSafety(text).censoredText
}

/**
 * Validate URL safety (only allows http/https and blocks javascript: or phishing schemes)
 */
export function isSafeUrl(url: string): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Extract clean links from a chat message
 */
export function extractUrls(text: string): string[] {
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const matches = text.match(urlRegex)
  if (!matches) return []
  return matches.filter(isSafeUrl)
}
