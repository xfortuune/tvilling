import { useEffect, useState } from 'react';

/** Alias habituales: algunos navegadores anuncian el noruego como "no-NO". */
const ALIASES: Record<string, string[]> = {
  nb: ['nb', 'no'],
  no: ['nb', 'no'],
};

const norm = (lang: string) => lang.replace('_', '-').toLowerCase();

export function findVoice(voices: SpeechSynthesisVoice[], code: string): SpeechSynthesisVoice | undefined {
  const target = norm(code);
  const exact = voices.find((v) => norm(v.lang) === target);
  if (exact) return exact;
  const base = target.split('-')[0];
  const bases = ALIASES[base] ?? [base];
  return voices.find((v) => bases.includes(norm(v.lang).split('-')[0]));
}

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Lista de voces disponibles; se actualiza cuando el navegador las carga. */
export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    supported() ? window.speechSynthesis.getVoices() : [],
  );
  useEffect(() => {
    if (!supported()) return;
    const update = () => setVoices(window.speechSynthesis.getVoices());
    update();
    window.speechSynthesis.addEventListener('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update);
  }, []);
  return voices;
}

export function speak(text: string, voice: SpeechSynthesisVoice) {
  if (!supported()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}
