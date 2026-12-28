// Tiny WebAudio rink sounds, synthesised — no audio files, works offline.
// The context is created on the first user gesture, as browsers require.
let audioContext = null;
export function unlockRinkAudio() {
  if (!audioContext && typeof window !== 'undefined' && window.AudioContext) {
    try { audioContext = new window.AudioContext(); } catch { audioContext = null; }
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
}
function tone(frequency, seconds, type, gainValue, slideTo) {
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, audioContext.currentTime + seconds);
  gain.gain.setValueAtTime(gainValue, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + seconds);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + seconds);
}
export function playReleaseSlide() { tone(180, 0.35, 'sine', 0.05, 90); }
export function playStoneClack(strength) {
  const loudness = Math.min(0.22, 0.05 + strength / 900);
  tone(1450, 0.09, 'triangle', loudness, 700);
  tone(2900, 0.05, 'sine', loudness * 0.6, 1600);
}
export function playSweepBrush() { tone(520, 0.07, 'sawtooth', 0.018, 340); }
export function playScoreChime(wonEnd) {
  if (wonEnd) { tone(660, 0.18, 'triangle', 0.09); setTimeout(() => tone(990, 0.3, 'triangle', 0.09), 130); }
  else tone(330, 0.3, 'triangle', 0.07, 220);
}
