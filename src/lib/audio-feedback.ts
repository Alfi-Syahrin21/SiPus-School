'use client';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function playTone(frequency: number, durationSec: number, startOffsetSec = 0, type: OscillatorType = 'sine') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffsetSec;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + durationSec);
  } catch {
    // Abaikan jika browser memblokir autoplay audio
  }
}

/**
 * Beep tinggi singkat saat scan/transaksi berhasil.
 */
export function playSuccessBeep(): void {
  playTone(980, 0.09, 0, 'sine');
}

/**
 * Beep ganda nada rendah saat scan gagal atau diblokir.
 */
export function playErrorBeep(): void {
  playTone(260, 0.11, 0, 'triangle');
  playTone(220, 0.14, 0.14, 'triangle');
}

