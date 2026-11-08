// ──────────────────────────────────────────────────────────────
// Automated Verification Suite for Cineverse Google OAuth & PKCE Flow
// ──────────────────────────────────────────────────────────────

import { readFileSync } from 'fs'
import { join } from 'path'
import { createClient } from '@supabase/supabase-js'

const testResults = []

function assert(description, condition, details = '') {
  if (condition) {
    testResults.push({ description, status: 'PASSED', details })
    console.log(`✅ [PASSED] ${description}`)
  } else {
    testResults.push({ description, status: 'FAILED', details })
    console.error(`❌ [FAILED] ${description}: ${details}`)
  }
}

console.log('──────────────────────────────────────────────────────────────')
console.log('RUNNING CINEVERSE GOOGLE OAUTH & PKCE CONFIGURATION TESTS')
console.log('──────────────────────────────────────────────────────────────\n')

// ─── 1. Static Configuration Verification ───
const clientSource = readFileSync(join(process.cwd(), 'src/utils/supabase/client.ts'), 'utf-8')
const authServiceSource = readFileSync(join(process.cwd(), 'src/services/auth/authService.ts'), 'utf-8')
const authPageSource = readFileSync(join(process.cwd(), 'src/pages/AuthPage.tsx'), 'utf-8')

assert(
  '1.1: Supabase client has flowType configured as "pkce" (not implicit)',
  clientSource.includes("flowType: 'pkce'") && !clientSource.includes("flowType: 'implicit'"),
  'Client must use PKCE grant for secure authorization code exchange'
)

assert(
  '1.2: Supabase client has detectSessionInUrl set to true',
  clientSource.includes('detectSessionInUrl: true'),
  'detectSessionInUrl must be enabled to process callback URLs'
)

assert(
  '1.3: Supabase URL matches the target project instance',
  clientSource.includes('https://hreiomdmiqqazuxlvyep.supabase.co'),
  'Supabase project URL must point to hreiomdmiqqazuxlvyep.supabase.co'
)

assert(
  '1.4: Production callback destination is configured as https://cineverse.hiotaku.in/auth',
  authServiceSource.includes('https://cineverse.hiotaku.in/auth'),
  'Production callback destination must be https://cineverse.hiotaku.in/auth'
)

assert(
  '1.5: Stale verifier wiping loop is removed to prevent destroying in-flight PKCE verifiers',
  !authServiceSource.includes("k.includes('code-verifier') || k.includes('oauth')"),
  'Code verifiers must not be aggressively purged from storage'
)

// ─── 2. Runtime PKCE Challenge & Verifier Storage Verification ───
const mockStorage = new Map()
const testStorage = {
  getItem: (key) => mockStorage.get(key) || null,
  setItem: (key, val) => mockStorage.set(key, val),
  removeItem: (key) => mockStorage.delete(key),
}

const testClient = createClient(
  'https://hreiomdmiqqazuxlvyep.supabase.co',
  'sb_publishable_vSrK8NCXT8tt2JSvcOTfyQ_Yqkb_RD2',
  {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: true,
      storage: testStorage,
    },
  }
)

const oauthRes = await testClient.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: 'https://cineverse.hiotaku.in/auth',
    skipBrowserRedirect: true,
  },
})

assert(
  '2.1: signInWithOAuth succeeds without client-side errors',
  oauthRes.error === null && !!oauthRes.data?.url,
  `Error: ${oauthRes.error?.message}`
)

const generatedUrl = new URL(oauthRes.data.url)

assert(
  '2.2: Generated URL points to Supabase authorize endpoint',
  generatedUrl.origin === 'https://hreiomdmiqqazuxlvyep.supabase.co' &&
  generatedUrl.pathname === '/auth/v1/authorize',
  `Actual URL: ${oauthRes.data.url}`
)

assert(
  '2.3: Provider parameter is "google"',
  generatedUrl.searchParams.get('provider') === 'google',
  'Provider must be google'
)

assert(
  '2.4: redirect_to parameter is https://cineverse.hiotaku.in/auth',
  generatedUrl.searchParams.get('redirect_to') === 'https://cineverse.hiotaku.in/auth',
  `Actual redirect_to: ${generatedUrl.searchParams.get('redirect_to')}`
)

assert(
  '2.5: PKCE code_challenge is generated in the authorize URL',
  !!generatedUrl.searchParams.get('code_challenge'),
  'code_challenge must be present in query parameters'
)

assert(
  '2.6: PKCE code_challenge_method is set to "s256"',
  generatedUrl.searchParams.get('code_challenge_method') === 's256',
  'code_challenge_method must be s256'
)

const storageKeys = Array.from(mockStorage.keys())
const hasVerifier = storageKeys.some((k) => k.includes('code-verifier'))

assert(
  '2.7: PKCE code_verifier is preserved and written to client storage',
  hasVerifier,
  `Storage keys found: ${storageKeys.join(', ')}`
)

// ─── 3. Supabase Backend to Google OAuth Redirect Verification ───
const authorizeCheckUrl = `https://hreiomdmiqqazuxlvyep.supabase.co/auth/v1/authorize?provider=google&redirect_to=https%3A%2F%2Fcineverse.hiotaku.in%2Fauth`
const authResponse = await fetch(authorizeCheckUrl, { redirect: 'manual' })

assert(
  '3.1: Supabase authorize endpoint responds with 302 redirect',
  authResponse.status === 302,
  `Expected 302, got ${authResponse.status}`
)

const googleRedirectLocation = authResponse.headers.get('location') || ''
assert(
  '3.2: Supabase redirects to Google Accounts OAuth endpoint',
  googleRedirectLocation.startsWith('https://accounts.google.com/o/oauth2/v2/auth'),
  `Redirect location: ${googleRedirectLocation}`
)

const googleUrl = new URL(googleRedirectLocation)

assert(
  '3.3: Google OAuth redirect_uri is the Supabase callback URL',
  googleUrl.searchParams.get('redirect_uri') === 'https://hreiomdmiqqazuxlvyep.supabase.co/auth/v1/callback',
  `Actual redirect_uri: ${googleUrl.searchParams.get('redirect_uri')}`
)

assert(
  '3.4: Google OAuth preserves state parameter',
  !!googleUrl.searchParams.get('state'),
  'state parameter must be present to preserve OAuth session'
)

assert(
  '3.5: Google OAuth preserves redirect_to parameter pointing to Cineverse production callback',
  googleUrl.searchParams.get('redirect_to') === 'https://cineverse.hiotaku.in/auth',
  `Actual redirect_to in Google URL: ${googleUrl.searchParams.get('redirect_to')}`
)

// ─── 4. Popup & Code Exchange Integration Verification ───
assert(
  '4.1: AuthPage imports and utilizes exchangeAuthCode',
  authPageSource.includes('exchangeAuthCode') &&
  authPageSource.includes("const authCode = searchParams.get('code')"),
  'AuthPage must extract code from URL and invoke exchangeAuthCode'
)

assert(
  '4.2: AuthPage handles cross-window postMessage from OAuth popup',
  authPageSource.includes("type === 'CINEVERSE_GOOGLE_AUTH_SUCCESS'") &&
  authPageSource.includes("type === 'CINEVERSE_GOOGLE_AUTH_CODE'"),
  'AuthPage must listen for popup authentication events'
)

assert(
  '4.3: Popup authentication remains enabled in signInWithGoogle',
  authServiceSource.includes('window.open(') &&
  authServiceSource.includes('supabase_google_auth'),
  'signInWithGoogle must keep popup authentication enabled'
)

console.log('\n──────────────────────────────────────────────────────────────')
const totalPassed = testResults.filter((r) => r.status === 'PASSED').length
const totalFailed = testResults.filter((r) => r.status === 'FAILED').length
console.log(`TOTAL TESTS: ${testResults.length} | PASSED: ${totalPassed} | FAILED: ${totalFailed}`)
console.log('──────────────────────────────────────────────────────────────')

if (totalFailed > 0) {
  process.exit(1)
} else {
  console.log('🎉 ALL GOOGLE OAUTH & PKCE CONFIGURATION TESTS PASSED!')
}
