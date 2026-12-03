import { BANDS, needsAudioGraph, type SoundSettings } from './sound'

type Graph = {
  context: AudioContext
  filters: BiquadFilterNode[]
  panner: StereoPannerNode | null
  analyser: AnalyserNode
}

let graph: Graph | null = null

function build(audio: HTMLAudioElement): Graph | null {
  const Context =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Context) return null

  const context = new Context()
  const source = context.createMediaElementSource(audio)

  const filters = BANDS.map((band, i) => {
    const filter = context.createBiquadFilter()
    filter.type = i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking'
    filter.frequency.value = band.hz
    filter.Q.value = 1
    return filter
  })
  const panner = typeof context.createStereoPanner === 'function' ? context.createStereoPanner() : null

  // Pembatas di ujung rantai: menahan puncak supaya penguatan equalizer tidak membuat suara pecah.
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -2
  limiter.knee.value = 0
  limiter.ratio.value = 20
  limiter.attack.value = 0.003
  limiter.release.value = 0.25

  const analyser = context.createAnalyser()
  analyser.fftSize = 256

  const chain: AudioNode[] = [source, ...filters, ...(panner ? [panner] : []), limiter, analyser]
  chain.forEach((node, i) => node.connect(chain[i + 1] ?? context.destination))

  return { context, filters, panner, analyser }
}

/**
 * Menerapkan pengaturan suara ke elemen audio.
 *
 * Kecepatan diatur langsung di elemennya. Equalizer dan keseimbangan memakai Web Audio,
 * dan rantainya baru dibuat saat pertama kali dibutuhkan: begitu dibuat, elemen audio
 * selamanya lewat rantai itu, dan di sebagian HP pemutaran lewat Web Audio bisa terhenti
 * saat layar dikunci. Selama pengaturan masih bawaan, pemutaran tetap lewat jalur biasa.
 */
export function applySound(audio: HTMLAudioElement, settings: SoundSettings): void {
  audio.defaultPlaybackRate = settings.speed
  audio.playbackRate = settings.speed

  if (!graph && !needsAudioGraph(settings)) return
  graph ??= build(audio)
  if (!graph) return

  const now = graph.context.currentTime
  graph.filters.forEach((filter, i) => filter.gain.setTargetAtTime(settings.bands[i] ?? 0, now, 0.02))
  graph.panner?.pan.setTargetAtTime(settings.balance, now, 0.02)
  resumeSound()
}

/** Browser menahan Web Audio sampai ada tindakan pengguna; panggil ini saat pemutaran dimulai. */
export function resumeSound(): void {
  if (graph?.context.state === 'suspended') void graph.context.resume().catch(() => {})
}

/** Puncak sinyal saat ini (0 sampai 1) setelah diolah, atau null kalau Web Audio belum dipakai. */
export function soundPeak(): number | null {
  if (!graph) return null
  const samples = new Uint8Array(graph.analyser.fftSize)
  graph.analyser.getByteTimeDomainData(samples)
  return samples.reduce((peak, value) => Math.max(peak, Math.abs(value - 128) / 128), 0)
}
