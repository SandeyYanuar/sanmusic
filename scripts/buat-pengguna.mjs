// Membuat akun pengguna 2 dan 3 di proyek Supabase, lalu mencatat kata sandinya di .env.
// Jalankan: npm run buat:pengguna
//
// Butuh di .env:
//   SUPABASE_SECRET_KEY        kunci rahasia proyek (hapus lagi setelah selesai)
//   SANMUSIC_USER_2_EMAIL      email pengguna kedua
//   SANMUSIC_USER_3_EMAIL      email pengguna ketiga
// Pengguna 1 adalah pemilik (SANMUSIC_TEST_EMAIL / SANMUSIC_TEST_PASSWORD) dan tidak disentuh.
// Kata sandi tidak pernah dicetak ke layar.
import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const ENV_FILE = '.env'
const url = process.env.VITE_SUPABASE_URL
const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const secretKey = process.env.SUPABASE_SECRET_KEY

if (!url || !publishableKey || !secretKey) {
  console.error('Isi SUPABASE_SECRET_KEY di .env lebih dulu (dasbor Supabase: Project Settings > API Keys > Secret keys).')
  process.exit(2)
}

const options = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(url, secretKey, options)

/** Menulis atau mengganti satu baris NAMA=nilai di .env tanpa menyentuh baris lain. */
function setEnv(name, value) {
  const lines = readFileSync(ENV_FILE, 'utf8').split('\n')
  const at = lines.findIndex((line) => line.startsWith(`${name}=`))
  if (at === -1) lines.push(`${name}=${value}`)
  else lines[at] = `${name}=${value}`
  writeFileSync(ENV_FILE, lines.join('\n'))
}

let failed = 0

for (const n of [2, 3]) {
  const email = process.env[`SANMUSIC_USER_${n}_EMAIL`]?.trim()
  if (!email) {
    console.log(`Pengguna ${n}: SANMUSIC_USER_${n}_EMAIL masih kosong, dilewati.`)
    continue
  }

  let password = process.env[`SANMUSIC_USER_${n}_PASSWORD`]?.trim()
  const { error } = await admin.auth.admin.createUser({
    email,
    password: password || (password = randomBytes(12).toString('base64url')),
    email_confirm: true,
  })

  if (error?.code === 'email_exists') {
    console.log(`Pengguna ${n} (${email}): akunnya sudah ada, tidak diubah.`)
  } else if (error) {
    failed += 1
    console.log(`Pengguna ${n} (${email}): GAGAL dibuat (${error.code ?? error.message}).`)
    continue
  } else {
    setEnv(`SANMUSIC_USER_${n}_PASSWORD`, password)
    console.log(`Pengguna ${n} (${email}): akun dibuat, kata sandi dicatat di .env.`)
  }

  // Buktikan akunnya bisa dipakai dan tidak melihat lagu pengguna lain.
  if (!password) {
    console.log(`  Tidak diuji: kata sandi pengguna ${n} tidak ada di .env.`)
    continue
  }
  const user = createClient(url, publishableKey, options)
  const signIn = await user.auth.signInWithPassword({ email, password })
  if (signIn.error) {
    failed += 1
    console.log(`  GAGAL masuk dengan kata sandi di .env (${signIn.error.code}).`)
    continue
  }
  const own = await user.from('tracks').select('user_id')
  const foreign = (own.data ?? []).filter((row) => row.user_id !== signIn.data.user.id).length
  const { data: everyone } = await admin.from('tracks').select('storage_path, user_id')
  const someoneElses = (everyone ?? []).find((row) => row.user_id !== signIn.data.user.id)
  let fileBlocked = 'tidak diuji (belum ada lagu milik pengguna lain)'
  if (someoneElses) {
    const attempt = await user.storage.from('tracks').createSignedUrl(someoneElses.storage_path, 60)
    fileBlocked = attempt.error ? 'ditolak' : 'TEMBUS'
    if (!attempt.error) failed += 1
  }
  if (foreign > 0) failed += 1
  console.log(`  Bisa masuk. Lagu pengguna lain yang terlihat: ${foreign}. Akses ke file pengguna lain: ${fileBlocked}.`)
  await user.auth.signOut()
}

console.log(failed === 0 ? '\nSelesai tanpa kegagalan.' : `\n${failed} hal GAGAL.`)
console.log('Hapus baris SUPABASE_SECRET_KEY dari .env kalau sudah tidak diperlukan.')
process.exit(failed === 0 ? 0 : 1)
