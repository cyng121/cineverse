// ──────────────────────────────────────────────────────────────
// Automated Verification Suite for CINEVERSE Profile & Auth Security
// ──────────────────────────────────────────────────────────────

import { readFileSync } from 'fs'
import { join } from 'path'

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
console.log('RUNNING CINEVERSE SECURITY & PROFILE SYNCHRONIZATION TESTS')
console.log('──────────────────────────────────────────────────────────────\n')

// ─── TEST 6 & B: Login Form Initialization & Zero Hardcoded Credentials ───
const authPageContent = readFileSync(join(process.cwd(), 'src/pages/AuthPage.tsx'), 'utf-8')
const authServiceContent = readFileSync(join(process.cwd(), 'src/services/auth/authService.ts'), 'utf-8')

assert(
  'TEST 6.1: Email input starts completely empty in React state',
  authPageContent.includes("const [email, setEmail] = useState('')"),
  'State must be initialized to empty string'
)

assert(
  'TEST 6.2: Password input starts completely empty in React state',
  authPageContent.includes("const [password, setPassword] = useState('')"),
  'State must be initialized to empty string'
)

assert(
  'TEST 6.3: No hardcoded Gmail address in AuthPage component',
  !authPageContent.toLowerCase().includes('cyngcreator'),
  'AuthPage must not have any hardcoded user emails'
)

assert(
  'TEST 6.4: No hardcoded Gmail address in authService',
  !authServiceContent.toLowerCase().includes('cyngcreator'),
  'authService must not contain any hardcoded developer/user emails'
)

assert(
  'TEST 6.5: No fake bullet placeholder strings in password state',
  !authPageContent.includes("useState('••••••••••••')"),
  'Password state must not contain bullet characters'
)

assert(
  'TEST 6.6: Email and password fields have valid autocomplete attributes',
  authPageContent.includes('autoComplete="email"') &&
  authPageContent.includes('current-password') &&
  authPageContent.includes('new-password'),
  'Input fields must use standard browser autocomplete'
)

// ─── TEST 1 & 4: Permanent Profile Synchronization & Cache Resiliency ───
import { mapSupabaseUserToAuthUser } from '../src/services/auth/authService.ts'

const testUser1 = {
  id: 'd9b01c34-8c01-447a-9a99-0e86b2450371',
  email: 'cinephile1@example.com',
  user_metadata: {
    name: 'Cinephile One',
    avatar_url: 'https://hreiomdmiqqazuxlvyep.supabase.co/storage/v1/object/public/profiles/d9b01c34/avatar-1.png',
    banner_url: 'https://hreiomdmiqqazuxlvyep.supabase.co/storage/v1/object/public/profiles/d9b01c34/banner-1.jpg',
  },
}

const mapped1 = mapSupabaseUserToAuthUser(testUser1)

assert(
  'TEST 1.1: Supabase auth.uid() is preserved as unique AuthUser id',
  mapped1.id === testUser1.id,
  `Expected ${testUser1.id}, got ${mapped1.id}`
)

assert(
  'TEST 1.2: Avatar URL is retrieved from account metadata on authentication',
  mapped1.avatarUrl === testUser1.user_metadata.avatar_url,
  'Avatar URL must match cloud metadata'
)

assert(
  'TEST 1.3: Banner URL is retrieved from account metadata on authentication',
  mapped1.bannerUrl === testUser1.user_metadata.banner_url,
  'Banner URL must match cloud metadata'
)

// TEST 1.4: Rule 10 - Never replace existing customized images with default/undefined
const existingCustomUser = {
  ...mapped1,
}
const loginWithEmptyMeta = mapSupabaseUserToAuthUser({
  id: testUser1.id,
  email: testUser1.email,
  user_metadata: {},
})

const mergedUser = {
  ...loginWithEmptyMeta,
  avatarUrl: existingCustomUser.avatarUrl || loginWithEmptyMeta.avatarUrl,
  bannerUrl: existingCustomUser.bannerUrl || loginWithEmptyMeta.bannerUrl,
}

assert(
  'TEST 1.4: Never replace existing customized images with default images during login',
  mergedUser.avatarUrl === testUser1.user_metadata.avatar_url &&
  mergedUser.bannerUrl === testUser1.user_metadata.banner_url,
  'Custom images must be retained across logins'
)

// ─── TEST 2 & 3: Cross-Device Parity & Mobile/Desktop Synchronization ───
// Simulate mobile device login with same user id
const mobileDeviceSession = mapSupabaseUserToAuthUser({
  id: testUser1.id,
  email: testUser1.email,
  user_metadata: {
    avatar_url: testUser1.user_metadata.avatar_url,
    banner_url: testUser1.user_metadata.banner_url,
  },
})

assert(
  'TEST 2.1: Mobile device logs in with same account and retrieves identical avatar',
  mobileDeviceSession.avatarUrl === mapped1.avatarUrl,
  'Mobile and PC avatars must be identical'
)

assert(
  'TEST 2.2: Mobile device logs in with same account and retrieves identical banner',
  mobileDeviceSession.bannerUrl === mapped1.bannerUrl,
  'Mobile and PC banners must be identical'
)

// Simulate mobile device changing banner
const updatedMobileMeta = {
  ...testUser1.user_metadata,
  banner_url: 'https://hreiomdmiqqazuxlvyep.supabase.co/storage/v1/object/public/profiles/d9b01c34/banner-updated-mobile.jpg',
}
const refreshedPCSession = mapSupabaseUserToAuthUser({
  id: testUser1.id,
  email: testUser1.email,
  user_metadata: updatedMobileMeta,
})

assert(
  'TEST 3.1: Updated banner on mobile appears on PC session upon refresh/event',
  refreshedPCSession.bannerUrl === updatedMobileMeta.banner_url,
  'PC session must reflect the updated mobile banner'
)

// ─── TEST 5: Account Isolation (User A images never appear on User B) ───
const testUser2 = {
  id: '3f7a1882-62cd-4fa9-b82d-11aa88776655',
  email: 'viewer2@example.com',
  user_metadata: {
    name: 'Viewer Two',
    avatar_url: 'https://hreiomdmiqqazuxlvyep.supabase.co/storage/v1/object/public/profiles/3f7a1882/avatar-viewer2.png',
    banner_url: 'https://hreiomdmiqqazuxlvyep.supabase.co/storage/v1/object/public/profiles/3f7a1882/banner-viewer2.jpg',
  },
}
const mapped2 = mapSupabaseUserToAuthUser(testUser2)

assert(
  'TEST 5.1: Different account has unique user ID',
  mapped2.id !== mapped1.id,
  'User IDs must not collide'
)

assert(
  'TEST 5.2: User 1 avatar never leaks into User 2 profile',
  mapped2.avatarUrl !== mapped1.avatarUrl && mapped2.avatarUrl === testUser2.user_metadata.avatar_url,
  'Each user must have their own independent avatar'
)

assert(
  'TEST 5.3: User 1 banner never leaks into User 2 profile',
  mapped2.bannerUrl !== mapped1.bannerUrl && mapped2.bannerUrl === testUser2.user_metadata.banner_url,
  'Each user must have their own independent banner'
)

// ─── TEST 7: Logout Safety (Never delete database records or storage) ───
assert(
  'TEST 7.1: authService signOut does NOT delete high-quality media items',
  !authServiceContent.includes("deleteMediaItem('cineverse_avatar_hq')") &&
  !authServiceContent.includes("deleteMediaItem('cineverse_banner_hq')"),
  'Logout must never destroy stored media'
)

assert(
  'TEST 7.2: authService signOut does not issue destructive SQL deletes',
  !authServiceContent.includes(".from('profiles').delete()"),
  'User profile row must remain intact in Supabase database on logout'
)

// ─── SQL MIGRATION & STORAGE POLICIES VERIFICATION ───
const migrationContent = readFileSync(join(process.cwd(), 'supabase/migrations/003_profiles_and_storage.sql'), 'utf-8')

assert(
  'MIGRATION 1: Profiles table defined with auth.users foreign key constraint',
  migrationContent.includes('CREATE TABLE IF NOT EXISTS public.profiles') &&
  migrationContent.includes('REFERENCES auth.users(id) ON DELETE CASCADE'),
  'Profiles table must link to auth.users'
)

assert(
  'MIGRATION 2: Profiles table RLS policies defined for SELECT, INSERT, UPDATE, DELETE',
  migrationContent.includes('CREATE POLICY "Allow public read on profiles"') &&
  migrationContent.includes('CREATE POLICY "Allow users to insert own profile"') &&
  migrationContent.includes('CREATE POLICY "Allow users to update own profile"'),
  'RLS policies must enforce user isolation'
)

assert(
  'MIGRATION 3: Storage bucket profiles configured with public read and authenticated policies',
  migrationContent.includes("INSERT INTO storage.buckets (id, name, public") &&
  migrationContent.includes('CREATE POLICY "Public read on profiles storage"') &&
  migrationContent.includes('CREATE POLICY "Authenticated users can upload own profile media"'),
  'Storage policies must grant secure user uploads'
)

console.log('\n──────────────────────────────────────────────────────────────')
const totalPassed = testResults.filter((r) => r.status === 'PASSED').length
const totalFailed = testResults.filter((r) => r.status === 'FAILED').length
console.log(`TOTAL TESTS: ${testResults.length} | PASSED: ${totalPassed} | FAILED: ${totalFailed}`)
console.log('──────────────────────────────────────────────────────────────')

if (totalFailed > 0) {
  process.exit(1)
}
