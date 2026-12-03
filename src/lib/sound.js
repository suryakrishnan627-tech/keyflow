// Tiny WebAudio synth for key feedback — no audio files needed.
let ctx = null

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

const PRESETS = {
  click: { type: 'square', freq: 1800, decay: 0.025, gain: 0.05, noise: 0.6 },
  soft: { type: 'sine', freq: 520, decay: 0.05, gain: 0.08, noise: 0.15 },
  mech: { type: 'triangle', freq: 240, decay: 0.06, gain: 0.12, noise: 0.9 },
}

export function playKey(kind = 'click', isError = false) {
  const a = audio()
  if (!a) return
  const p = PRESETS[kind] ?? PRESETS.click
  const t = a.currentTime
  const out = a.createGain()
  out.gain.setValueAtTime(p.gain, t)
  out.gain.exponentialRampToValueAtTime(0.0001, t + p.decay + (isError ? 0.08 : 0))
  out.connect(a.destination)

  const osc = a.createOscillator()
  osc.type = isError ? 'sawtooth' : p.type
  osc.frequency.setValueAtTime(isError ? 140 : p.freq * (0.95 + Math.random() * 0.1), t)
  osc.connect(out)
  osc.start(t)
  osc.stop(t + p.decay + 0.1)

  if (p.noise > 0 && !isError) {
    const len = Math.floor(a.sampleRate * 0.02)
    const buf = a.createBuffer(1, len, a.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = a.createBufferSource()
    src.buffer = buf
    const ng = a.createGain()
    ng.gain.value = p.noise * p.gain
    src.connect(ng)
    ng.connect(a.destination)
    src.start(t)
  }
}
