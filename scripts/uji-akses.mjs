// Uji akses terhadap proyek Supabase asli. Jalankan: npm run uji:akses
// Membuat satu lagu uji atas nama pemilik, memeriksa aturan akses, lalu menghapusnya lagi.
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const email = process.env.SANMUSIC_TEST_EMAIL
const password = process.env.SANMUSIC_TEST_PASSWORD

if (!url || !key || !email || !password) {
  console.error('Isi VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, SANMUSIC_TEST_EMAIL, dan SANMUSIC_TEST_PASSWORD di .env.')
  process.exit(2)
}

const options = { auth: { persistSession: false, autoRefreshToken: false } }
const owner = createClient(url, key, options)
const anon = createClient(url, key, options)

let failed = 0
function check(name, ok, detail = '') {
  if (!ok) failed += 1
  console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${name}${detail ? `  (${detail})` : ''}`)
}

const { data: signIn, error: signInError } = await owner.auth.signInWithPassword({ email, password })
if (signInError) {
  console.error(`Tidak bisa masuk sebagai pemilik: ${signInError.code ?? signInError.message}`)
  process.exit(2)
}
const userId = signIn.user.id
check('pemilik bisa masuk', true)

// Satu bingkai MPEG-1 Layer III (128 kbps, 44,1 kHz) berisi senyap: 417 byte.
const mp3 = new Uint8Array(417)
mp3.set([0xff, 0xfb, 0x90, 0x00])

const trackId = crypto.randomUUID()
const path = `${userId}/${trackId}.mp3`
const strangerId = crypto.randomUUID()
const bucket = 'tracks'

try {
  // --- Pemilik ---
  const up = await owner.storage.from(bucket).upload(path, mp3, { contentType: 'audio/mpeg' })
  check('pemilik bisa mengunggah mp3 ke foldernya', !up.error, up.error?.message)

  const ins = await owner.from('tracks').insert({
    id: trackId,
    user_id: userId,
    title: 'Uji akses sanmusic',
    size_bytes: mp3.length,
    storage_path: path,
  })
  check('pemilik bisa mencatat lagu', !ins.error, ins.error?.message)

  const sel = await owner.from('tracks').select('id').eq('id', trackId)
  check('pemilik bisa membaca lagunya', sel.data?.length === 1, sel.error?.message)

  const upd = await owner.from('tracks').update({ title: 'Uji akses sanmusic (diubah)', artist: 'Uji' }).eq('id', trackId).select('title')
  check('pemilik bisa mengubah keterangan lagunya', upd.data?.[0]?.title === 'Uji akses sanmusic (diubah)', upd.error?.message)

  await anon.from('tracks').update({ title: 'diubah orang lain' }).eq('id', trackId)
  const afterAnon = await owner.from('tracks').select('title').eq('id', trackId)
  check('tanpa masuk: tidak bisa mengubah keterangan lagu', afterAnon.data?.[0]?.title === 'Uji akses sanmusic (diubah)')

  const signed = await owner.storage.from(bucket).createSignedUrl(path, 60)
  let playable = false
  if (signed.data?.signedUrl) {
    const res = await fetch(signed.data.signedUrl, { headers: { Range: 'bytes=0-3' } })
    const bytes = new Uint8Array(await res.arrayBuffer())
    playable = (res.status === 206 || res.status === 200) && bytes[0] === 0xff && bytes[1] === 0xfb
  }
  check('alamat bertanda tangan bisa diputar (mendukung potongan)', playable, signed.error?.message)

  // --- Batas pemilik ---
  const png = await owner.storage
    .from(bucket)
    .upload(`${userId}/${crypto.randomUUID()}.png`, new Uint8Array([1, 2, 3]), { contentType: 'image/png' })
  check('unggahan bukan mp3 ditolak', !!png.error)

  const foreignUp = await owner.storage
    .from(bucket)
    .upload(`${strangerId}/${crypto.randomUUID()}.mp3`, mp3, { contentType: 'audio/mpeg' })
  check('unggahan ke folder pengguna lain ditolak', !!foreignUp.error)

  const foreignRow = await owner.from('tracks').insert({
    user_id: strangerId,
    title: 'Milik orang lain',
    size_bytes: 1,
    storage_path: `${strangerId}/x.mp3`,
  })
  check('mencatat lagu atas nama pengguna lain ditolak', !!foreignRow.error)

  // --- Tanpa masuk ---
  const anonSel = await anon.from('tracks').select('id')
  check('tanpa masuk: tidak bisa membaca daftar lagu', !!anonSel.error || anonSel.data.length === 0)

  const anonDl = await anon.storage.from(bucket).download(path)
  check('tanpa masuk: tidak bisa mengunduh file walau tahu alamatnya', !!anonDl.error)

  const publicRes = await fetch(`${url}/storage/v1/object/public/${bucket}/${path}`)
  check('tanpa masuk: alamat publik file tidak berfungsi', !publicRes.ok, `kode ${publicRes.status}`)

  const anonSigned = await anon.storage.from(bucket).createSignedUrl(path, 60)
  check('tanpa masuk: tidak bisa membuat alamat bertanda tangan', !!anonSigned.error)

  await anon.storage.from(bucket).remove([path])
  await anon.from('tracks').delete().eq('id', trackId)
  const still = await owner.from('tracks').select('id').eq('id', trackId)
  const stillFile = await owner.storage.from(bucket).download(path)
  check('tanpa masuk: tidak bisa menghapus lagu atau file', still.data?.length === 1 && !stillFile.error)

  const anonUp = await anon.storage
    .from(bucket)
    .upload(`${userId}/${crypto.randomUUID()}.mp3`, mp3, { contentType: 'audio/mpeg' })
  check('tanpa masuk: tidak bisa mengunggah', !!anonUp.error)

  const signup = await anon.auth.signUp({ email: 'uji-pendaftaran@example.com', password: crypto.randomUUID() })
  check('pendaftaran akun baru ditolak', signup.error?.code === 'signup_disabled', signup.error?.code)
} finally {
  // --- Bersihkan ---
  const delRow = await owner.from('tracks').delete().eq('id', trackId)
  const delFile = await owner.storage.from(bucket).remove([path])
  const gone = await owner.storage.from(bucket).list(userId, { search: trackId })
  check('lagu uji terhapus bersih', !delRow.error && !delFile.error && gone.data?.length === 0)
  await owner.auth.signOut()
}

console.log(failed === 0 ? '\nSemua pemeriksaan lulus.' : `\n${failed} pemeriksaan GAGAL.`)
process.exit(failed === 0 ? 0 : 1)
