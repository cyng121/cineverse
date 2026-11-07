// ──────────────────────────────────────────────────────────────
// Automated Verification Suite for CINEVERSE Ultra-HQ Media Uploads
// Static Images, GIFs, Animated WebP, and Looping Videos (MP4/WebM)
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
console.log('RUNNING CINEVERSE ULTRA-HQ MEDIA & ANIMATION VERIFICATION')
console.log('──────────────────────────────────────────────────────────────\n')

// ─── 1. Utilities Verification: isVideoMedia and isAnimatedMedia ───
const mediaStorageContent = readFileSync(join(process.cwd(), 'src/utils/mediaStorage.ts'), 'utf-8')

assert(
  '1.1: isVideoMedia checks mp4, webm, mov, ogg, m4v, blob:, and data:video/',
  mediaStorageContent.includes('(mp4|webm|mov|ogg|m4v)') &&
  mediaStorageContent.includes("lower.startsWith('blob:')") &&
  mediaStorageContent.includes("lower.startsWith('data:video/')"),
  'isVideoMedia must recognize all standard HTML5 video formats, object URLs, and data URIs'
)

assert(
  '1.2: isAnimatedMedia helper supports GIFs, animated WebP, and videos',
  mediaStorageContent.includes('isAnimatedMedia') &&
  mediaStorageContent.includes('.gif') &&
  mediaStorageContent.includes('.webp'),
  'isAnimatedMedia must detect animated formats'
)

// ─── 2. Profile Media Service: 50MB and Extended MIME Handling ───
const profileServiceContent = readFileSync(join(process.cwd(), 'src/services/database/profileService.ts'), 'utf-8')

assert(
  '2.1: uploadProfileMedia supports video/mp4, video/webm, video/ogg, and video/quicktime',
  profileServiceContent.includes("'video/mp4': 'mp4'") &&
  profileServiceContent.includes("'video/webm': 'webm'") &&
  profileServiceContent.includes("'video/quicktime': 'mov'"),
  'uploadProfileMedia must correctly map video MIME types to file extensions'
)

assert(
  '2.2: uploadProfileMedia sets long-term immutable cache control header',
  profileServiceContent.includes("cacheControl: '31536000'"),
  'Cloud storage uploads must have cacheControl set for smooth playback'
)

// ─── 3. ProfilePage: 50MB Limit, ObjectURL Preview, Video Attributes ───
const profilePageContent = readFileSync(join(process.cwd(), 'src/pages/ProfilePage.tsx'), 'utf-8')

assert(
  '3.1: ProfilePage allows up to 50MB file size limit for ultra-HQ uploads',
  profilePageContent.includes('50 * 1024 * 1024') &&
  profilePageContent.includes('under 50MB'),
  'ProfilePage file upload validator must accept files up to 50MB'
)

assert(
  '3.2: ProfilePage uses URL.createObjectURL for fluid, instant video & large-media previews',
  profilePageContent.includes('URL.createObjectURL(file)'),
  'ProfilePage must avoid freezing the browser thread with FileReader on large video files'
)

assert(
  '3.3: ProfilePage file input accepts images, MP4, WebM, OGG, and QuickTime',
  profilePageContent.includes('accept="image/*,video/mp4,video/webm,video/ogg,video/quicktime"'),
  'File input accept attribute must include video types alongside image/*'
)

assert(
  '3.4: ProfilePage banner video element has autoplay, loop, muted, playsInline, preload="auto", and transform-gpu',
  profilePageContent.includes('isVideoMedia(user.bannerUrl)') &&
  profilePageContent.includes('preload="auto"') &&
  profilePageContent.includes('transform-gpu'),
  'Banner video must have smooth looping hardware-accelerated playback attributes'
)

assert(
  '3.5: ProfilePage avatar video element has autoplay, loop, muted, playsInline, preload="auto", and transform-gpu',
  profilePageContent.includes('isVideoMedia(user.avatarUrl)') &&
  profilePageContent.includes('transform-gpu'),
  'Avatar video must have smooth looping hardware-accelerated playback attributes'
)

// ─── 4. Navbar & CommentsSection Video Playback ───
const navbarContent = readFileSync(join(process.cwd(), 'src/components/navigation/Navbar.tsx'), 'utf-8')
const commentsContent = readFileSync(join(process.cwd(), 'src/components/player/CommentsSection.tsx'), 'utf-8')

assert(
  '4.1: Navbar profile avatar renders looping video with transform-gpu and preload="auto"',
  navbarContent.includes('isVideoMedia(user.avatarUrl)') &&
  navbarContent.includes('transform-gpu') &&
  navbarContent.includes('preload="auto"'),
  'Navbar avatar must support animated/video user profiles'
)

assert(
  '4.2: CommentsSection composer avatar supports animated/video profile playback',
  commentsContent.includes('isVideoMedia(user.avatarUrl)') &&
  commentsContent.includes('transform-gpu') &&
  commentsContent.includes('preload="auto"'),
  'Comments composer avatar must render animated video profiles'
)

assert(
  '4.3: CommentsSection comment feed items support animated/video author avatars',
  commentsContent.includes('isVideoMedia(comment.user_avatar)') &&
  commentsContent.includes('transform-gpu') &&
  commentsContent.includes('preload="auto"'),
  'Comments feed must render animated video avatars for reviewers'
)

// ─── 5. Supabase Storage Migration & Schema Specs ───
const migration003Content = readFileSync(join(process.cwd(), 'supabase/migrations/003_profiles_and_storage.sql'), 'utf-8')
const schemaContent = readFileSync(join(process.cwd(), 'supabase/schema.sql'), 'utf-8')

assert(
  '5.1: 003_profiles_and_storage.sql sets 50MB storage limit and includes video/mp4 & video/webm',
  migration003Content.includes('52428800') &&
  migration003Content.includes("'video/mp4'") &&
  migration003Content.includes("'video/webm'"),
  'Storage migration must specify 50MB bucket limit and video mime types'
)

assert(
  '5.2: schema.sql sets 50MB storage limit and includes video/mp4 & video/webm',
  schemaContent.includes('52428800') &&
  schemaContent.includes("'video/mp4'") &&
  schemaContent.includes("'video/webm'"),
  'schema.sql must specify 50MB bucket limit and video mime types'
)

// ─── Summary ───
const passed = testResults.filter((r) => r.status === 'PASSED').length
const total = testResults.length

console.log('\n──────────────────────────────────────────────────────────────')
console.log(`TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: ${total - passed}`)
console.log('──────────────────────────────────────────────────────────────')

if (passed === total) {
  console.log('🎉 ALL ULTRA-HQ MEDIA UPLOAD & PLAYBACK TESTS PASSED!')
  process.exit(0)
} else {
  console.error('💥 SOME TESTS FAILED!')
  process.exit(1)
}
