let context: AudioContext | null = null

function playNote(audio: AudioContext, frequency: number, at: number, seconds: number, volume: number) {
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime((volume / 100) * 0.25, at + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(at)
  oscillator.stop(at + seconds + 0.1)
}

/** 花が咲いたときの、やわらかい和音。 */
export function playBloom(volume: number) {
  if (volume <= 0) return
  try {
    context ??= new AudioContext()
    void context.resume()
    for (const [i, frequency] of [523.25, 659.25, 783.99].entries()) {
      playNote(context, frequency, context.currentTime + i * 0.14, 1.2, volume)
    }
  } catch {
    // 音が出せない環境でも、ゲームは続ける。
  }
}

/** 1回できるたびに、少しずつ高くなる短い音。 */
export function playStep(count: number, volume: number) {
  if (volume <= 0) return
  const scale = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5]
  try {
    context ??= new AudioContext()
    void context.resume()
    playNote(context, scale[(count - 1) % scale.length], context.currentTime, 0.6, volume)
  } catch {
    // 音が出せない環境でも、ゲームは続ける。
  }
}

export function speak(text: string, volume: number) {
  if (volume <= 0 || !('speechSynthesis' in window)) return
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ja-JP'
  utterance.rate = 0.9
  utterance.volume = volume / 100
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
