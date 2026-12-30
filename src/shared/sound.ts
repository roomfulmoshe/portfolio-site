let ctx: AudioContext | undefined
export function unlockSound() {
  if (!window.AudioContext) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}
export function beep(hz: number, duration = 0.07, type: OscillatorType = 'sine', end = hz) {
  if (!ctx || ctx.state !== 'running' || document.hidden) return
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime
  osc.type = type
  osc.frequency.value = hz
  osc.frequency.exponentialRampToValueAtTime(end, t + duration)
  gain.gain.setValueAtTime(0.045, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(t + duration)
}
