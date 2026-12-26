let context: AudioContext | null = null

/** 花が咲いたときの、やわらかい和音。 */
export function playBloom(volume: number) {
  if (volume <= 0) return
  try {
    context ??= new AudioContext()
    void context.resume()
    const start = context.currentTime
    ;[523.25, 659.25, 783.99].forEach((frequency, i) => {
      const oscillator = context!.createOscillator()
      const gain = context!.createGain()
      const at = start + i * 0.14
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime((volume / 100) * 0.25, at + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.2)
      oscillator.connect(gain).connect(context!.destination)
      oscillator.start(at)
      oscillator.stop(at + 1.3)
    })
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
