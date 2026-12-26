const themes = {
  menu: [
    96,
    [
      50, 57, 62, 64, 66, 69, 64, 57, 47, 54, 61, 62, 66, 69, 66, 62, 43, 50, 59, 62, 66, 64, 59, 50, 45,
      52, 59, 61, 64, 69, 61, 57,
    ],
  ],
  court: [
    118,
    [
      42, 54, 61, 54, 45, 54, 59, 61, 38, 50, 57, 62, 45, 57, 59, 57, 40, 52, 59, 64, 43, 52, 57, 55, 45,
      57, 64, 61, 45, 59, 57, 52,
    ],
  ],
  win: [140, [50, 54, 57, 62, 66, 69, 74, 78, 81, 78, 74, 69, 71, 73, 74, 86]],
  loss: [76, [47, 54, 62, 61, 59, 57, 54, 50, 43, 50, 55, 59, 57, 54, 50, 47]],
}

// Keep the game's original instruments and arrangements. Render once per scene
// and fold the reverb and note tails into the start of the loop. The Web Audio
// clock then handles repetition, independent of rendering or timer throttling.
export function envelope(ctx, node, destination, duration, volume, start, attack = 0.006) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  node.connect(gain).connect(destination)
}
export function tone(ctx, destination, from, to, dur, volume, type, start) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, start)
  o.frequency.exponentialRampToValueAtTime(to, start + dur)
  envelope(ctx, o, destination, dur, volume, start)
  o.start(start)
  o.stop(start + dur + 0.01)
}
export function noiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}
export function noise(ctx, buffer, destination, dur, volume, from, to, start) {
  const s = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 1.6
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + dur)
  s.buffer = buffer
  s.loop = true
  s.connect(filter)
  envelope(ctx, filter, destination, dur, volume, start)
  s.start(start, Math.random())
  s.stop(start + dur + 0.01)
}

export async function renderTheme(id) {
  const [bpm, notes] = themes[id]
  const sr = 44100
  const length = Math.round(((notes.length * 30) / bpm) * sr)
  const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext
  const ctx = new Context(1, length + sr, sr)
  const mix = ctx.createGain(),
    delay = ctx.createDelay(),
    echo = ctx.createGain()
  delay.delayTime.value = 0.147
  echo.gain.value = 0.115
  mix.connect(ctx.destination)
  mix.connect(delay).connect(echo).connect(ctx.destination)
  const buffer = noiseBuffer(ctx)
  notes.forEach((n, i) => {
    const f = 440 * 2 ** ((n - 69) / 12),
      t = (i * 30) / bpm
    if (i % 2 === 0 || i % 5 === 0) tone(ctx, mix, f, f, 0.55, 0.12, 'sine', t)
    if (i % 4 === 0) {
      tone(ctx, mix, f / 2, f / 2, 1, 0.13, 'triangle', t)
      tone(ctx, mix, 145, 45, 0.19, 0.28, 'sine', t)
    }
    if (i % 4 === 2) noise(ctx, buffer, mix, 0.16, 0.062, 2500, 1700, t)
    if (i % 2 === 1) noise(ctx, buffer, mix, 0.066, 0.045, 8100, 4400, t)
  })
  const result = await ctx.startRendering()
  const data = result.getChannelData(0)
  for (let i = 0; i < sr; i++) data[i] += data[length + i]
  return { buffer: result, end: length / sr }
}
