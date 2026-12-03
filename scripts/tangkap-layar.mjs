// Tangkapan layar tiap halaman lewat Chrome tanpa jendela, masuk dengan akun uji di .env.
// Pakai: jalankan `npm run dev`, lalu
//   node --env-file=.env scripts/tangkap-layar.mjs <folder-keluaran> http://localhost:5173
import { spawn } from 'node:child_process'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [outDir, base] = process.argv.slice(2)
const email = process.env.SANMUSIC_TEST_EMAIL
const password = process.env.SANMUSIC_TEST_PASSWORD
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const profile = mkdtempSync(join(tmpdir(), 'sanmusic-shot-'))
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let target
for (let i = 0; i < 40 && !target; i++) {
  await sleep(250)
  try {
    const list = await (await fetch('http://127.0.0.1:9333/json')).json()
    target = list.find((t) => t.type === 'page')
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data)
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id) }
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value
const shot = async (name) => {
  const res = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(outDir, name), Buffer.from(res.result.data, 'base64'))
}
const viewport = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })

try {
  await send('Page.enable')
  await viewport(1280, 800)
  await send('Page.navigate', { url: `${base}/masuk` })
  await sleep(2500)
  await shot('1-masuk.png')

  await evaluate(`(() => {
    const set = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }
    set(document.getElementById('email'), ${JSON.stringify(email)})
    set(document.getElementById('password'), ${JSON.stringify(password)})
    document.querySelector('form').requestSubmit()
  })()`)
  await sleep(4000)
  console.log('setelah masuk:', await evaluate('location.pathname + " | " + (document.querySelector("h1")?.textContent ?? "")'))
  await shot('2-koleksi.png')

  await evaluate(`document.querySelector('button[aria-label^="Ubah keterangan"]')?.click()`)
  await sleep(600)
  await shot('3-dialog-ubah.png')
  await evaluate(`[...document.querySelectorAll('button')].find(b => b.textContent === 'Batal')?.click()`)

  await evaluate(`document.querySelector('a[href="/unggah"]').click()`)
  await sleep(1500)
  await shot('4-unggah.png')

  await viewport(390, 780, true)
  await evaluate(`document.querySelector('a[href="/"]').click()`)
  await sleep(1200)
  await shot('5-koleksi-hp.png')
  // Layar pemutar: tekan putar pada lagu pertama, lalu lihat apakah waktunya berjalan.
  await evaluate(`document.querySelector('button[aria-label^="Putar "]')?.click()`)
  await sleep(4500)
  const first = await evaluate('location.pathname + " | " + [...document.querySelectorAll("main span")].map(e => e.textContent).join(" ")')
  await shot('6-pemutar-hp.png')
  await sleep(2500)
  const second = await evaluate('[...document.querySelectorAll("main span")].map(e => e.textContent).join(" ")')
  console.log('layar pemutar:', first, '=> 2,5 detik kemudian:', second, '| galat:', await evaluate('document.querySelector("[role=alert]")?.textContent ?? "tidak ada"'))
  // Pengaturan suara: nyalakan equalizer, lalu pastikan suara yang diolah tidak senyap.
  const before = await evaluate('window.__sanmusicPuncak?.() ?? null')
  await evaluate(`document.querySelector('button[aria-label="Pengaturan suara"]')?.click()`)
  await sleep(400)
  await evaluate(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent === 'Bass kuat')?.click()`)
  let peak = 0
  for (let i = 0; i < 12; i++) {
    await sleep(200)
    peak = Math.max(peak, (await evaluate('window.__sanmusicPuncak?.() ?? 0')) ?? 0)
  }
  const afterEq = await evaluate('[...document.querySelectorAll("main span")].map(e => e.textContent).join(" ").slice(0, 40)')
  console.log('equalizer: puncak sebelum dinyalakan =', before, '| puncak setelah "Bass kuat" =', peak.toFixed(3), '| waktu:', afterEq.trim(), '| galat:', await evaluate('document.querySelector("[role=alert]")?.textContent ?? "tidak ada"'))
  await shot('9-pengaturan-suara-hp.png')
  await evaluate(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent === 'Selesai')?.click()`)
  await sleep(300)

  await viewport(1280, 800)
  await sleep(500)
  await shot('7-pemutar-desktop.png')
  await evaluate(`document.querySelector('button[aria-label="Kembali ke koleksi"]')?.click()`)
  await sleep(1200)
  console.log('setelah kembali:', await evaluate('location.pathname'))
  await shot('8-koleksi-sedang-memutar.png')
  console.log('galat konsol tidak diperiksa; tangkapan layar selesai')
} finally {
  ws.close()
  proc.kill()
}
