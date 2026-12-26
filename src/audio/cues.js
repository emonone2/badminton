// Source times in seconds in the gapless 44.1 kHz recording. Keep each impact's
// attack, but release before the adjacent cheers or the next rally instruction.
export const impacts = {
  serve: [0.518, 0.835, 0.57],
  clear: [14.703, 14.985, 0.63],
  reply: [13.088, 13.321, 0.65],
  drop: [5.745, 5.904, 0.55],
  netShot: [31.095, 31.256, 0.67],
  scoop: [4.163, 4.36, 0.62],
  drive: [5.011, 5.221, 0.61],
  smash: [20.645, 20.971, 0.88],
  jumpSmash: [16.392, 16.542, 0.88],
  hardReply: [2.127, 2.324, 0.67],
}
export const reactions = {
  clap: [3.259, 3.802, 0.89],
  applause: [16.554, 17.018, 0.98],
  whistle: [18.71, 19.605, 0.57],
  laugh: [21.537, 22.727, 0.81],
  cheer: [26.801, 28.952, 0.81],
  roar: [36.67, 38.037, 0.83],
}
export const calls = {
  attack: [11.56, 12.033, 0.94], // বসা
  goForIt: [6.771, 7.529, 0.77], // ফাটায় ফেল
  harder: [23.71, 24.79, 0.8], // জোরে এবার
  smashIt: [31.421, 32.205, 0.98], // ফাটাও
  amazed: [8.48, 10.641, 0.66], // ওরে!
  greatShot: [17.013, 18.682, 0.81], // অস্থির শট!
  wellDone: [25.55, 26.716, 0.77], // শাবাশ
  bravo: [33.238, 34.895, 0.78], // শাবাশ ব্যাটা
  team: [34.995, 36.617, 0.78], // Invitation to join the team
}

export function racketCue({ shot, jumping, i }) {
  switch (shot) {
    case 'serve':
      return 'serve'
    case 'drop':
      return i ? 'netShot' : 'drop'
    case 'dive':
      return i ? 'drive' : 'scoop'
    case 'smash':
      return jumping ? 'jumpSmash' : i ? 'hardReply' : 'smash'
    default:
      return i ? 'reply' : 'clear'
  }
}

// Some browsers expose the MP3 encoder delay, others strip the gapless padding.
// Locate the first strong transient to within a few samples on either decoder.
export function encoderOffset(buffer) {
  const sr = buffer.sampleRate
  const samples = buffer.getChannelData(0)
  for (let i = Math.floor(sr * 0.49); i < sr * 0.59; i++) {
    if (Math.abs(samples[i]) > 0.4) return i / sr - 0.53333
  }
  return 0
}

// Join quiet spectator sections with equal-power fades, including the seam
// from the last section back to the first. No impacts or foreground phrases.
const ambience = [
  [0.875, 2.057],
  [12.073, 13.045],
  [5.25, 5.702],
  [14.99, 16.368],
  [3.837, 4.132],
  [5.962, 6.409],
  [30.476, 31.053],
  [13.401, 14.654],
  [19.983, 20.581],
  [4.401, 4.958],
  [32.24, 32.67],
]
export function crowdLoop(ctx, recording, offset) {
  const sr = recording.sampleRate
  const overlap = Math.round(sr * 0.093)
  const spans = ambience.map(([a, b]) => [Math.round((a + offset) * sr), Math.round((b - a) * sr)])
  const length = spans.reduce((sum, [, size]) => sum + size - overlap, 0)
  const loop = ctx.createBuffer(recording.numberOfChannels, length, sr)
  const fade = Float32Array.from({ length: overlap }, (_, i) =>
    Math.sin((Math.PI * 0.5 * i) / (overlap - 1)),
  )
  for (let c = 0; c < recording.numberOfChannels; c++) {
    const input = recording.getChannelData(c),
      output = loop.getChannelData(c)
    let cursor = 0
    for (const [start, size] of spans) {
      for (let i = 0; i < size; i++) {
        const edge = Math.min(i, size - 1 - i)
        output[(cursor + i) % length] += input[start + i] * (edge < overlap ? fade[edge] : 1)
      }
      cursor += size - overlap
    }
  }
  return loop
}
