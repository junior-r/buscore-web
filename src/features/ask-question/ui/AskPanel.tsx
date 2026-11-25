'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { formatClock } from '@/shared/lib';
import { askText, askVoice, isSttUnavailable, type QaResult, type VoiceAnswer } from '../api/ask';
import { MAX_CLIP_MS, pickMimeType, plainSnippet } from '../model/recorder';

type Answer = QaResult & Partial<Pick<VoiceAnswer, 'transcript' | 'audioUrl' | 'spokenText'>>;

/** Reads `text` with the browser's own TTS (fallback when the server has no audio). */
function speakLocally(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'es-ES';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

/**
 * Ask BusCore by text or push-to-talk. Voice: MediaRecorder clip (≤ 15 s) → backend (Avra STT →
 * grounded answer → Piper audio). If the speech engine is off, the user is asked to type.
 */
export function AskPanel() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const play = (a: Answer) => {
    if (a.audioUrl) {
      audio.current?.pause();
      audio.current = new Audio(a.audioUrl);
      audio.current.play().catch(() => a.spokenText && speakLocally(a.spokenText));
    } else {
      const text = a.spokenText ?? a.short ?? (a.excerpts[0] ? plainSnippet(a.excerpts[0].snippet) : null);
      if (text) speakLocally(text);
    }
  };

  const text = useMutation({ mutationFn: askText, onSuccess: (r) => setAnswer(r) });
  const voice = useMutation({
    mutationFn: askVoice,
    onSuccess: (r) => {
      setAnswer(r);
      setQuestion(r.transcript);
      play(r);
    },
    onError: (e) => setNotice(isSttUnavailable(e) ? 'El reconocimiento de voz no está disponible ahora: escribe la pregunta.' : 'No se pudo procesar el audio.'),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (question.trim().length >= 3) text.mutate(question.trim());
  };

  const startRecording = async () => {
    setNotice(null);
    const mimeType = pickMimeType((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
    if (!mimeType || !navigator.mediaDevices) return setNotice('Este navegador no puede grabar audio: escribe la pregunta.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
      rec.ondataavailable = (ev) => chunks.push(ev.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const clip = new Blob(chunks, { type: mimeType });
        if (clip.size > 0) voice.mutate(clip);
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
      setTimeout(() => rec.state === 'recording' && rec.stop(), MAX_CLIP_MS);
    } catch {
      setNotice('Sin permiso para usar el micrófono: escribe la pregunta.');
    }
  };
  const stopRecording = () => recorder.current?.state === 'recording' && recorder.current.stop();

  const busy = text.isPending || voice.isPending;
  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="¿Qué habilita el VCORE? ¿Cómo mido un MOSFET en corto?" aria-label="Pregunta" className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700" />
        <button type="submit" disabled={busy} className="rounded-md border px-3 py-2 text-sm disabled:opacity-50">
          Preguntar
        </button>
        <button
          type="button"
          disabled={busy}
          onPointerDown={() => void startRecording()}
          onPointerUp={stopRecording}
          onPointerLeave={stopRecording}
          aria-pressed={recording}
          className={`rounded-md border px-3 py-2 text-sm disabled:opacity-50 ${recording ? 'border-red-500 text-red-600' : ''}`}
        >
          {recording ? 'Grabando… suelta para enviar' : 'Mantén para hablar'}
        </button>
      </form>
      {busy && <p className="text-sm text-zinc-500">Pensando…</p>}
      {notice && <p className="text-sm text-amber-700 dark:text-amber-400">{notice}</p>}
      {(text.error || (voice.error && !notice)) && <p className="text-sm text-red-600">No se pudo responder.</p>}
      {answer && <AnswerView answer={answer} onListen={() => play(answer)} />}
    </div>
  );
}

function AnswerView({ answer, onListen }: { answer: Answer; onListen: () => void }) {
  const list = answer.mode === 'ANSWER' ? answer.citations : answer.excerpts;
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800" aria-label="Respuesta">
      {answer.transcript && <p className="text-xs text-zinc-500">Escuché: «{answer.transcript}»</p>}
      {answer.mode === 'ANSWER' && <p>{answer.answer}</p>}
      {answer.mode === 'NOT_COVERED' && <p>No encontré eso en tus clases.</p>}
      {answer.mode === 'EXCERPTS_ONLY' && <p className="text-sm text-amber-700 dark:text-amber-400">{answer.degradedReason ?? 'Sin respuesta generada.'} Estos son los momentos más relevantes:</p>}
      {(answer.short || answer.spokenText || list.length > 0) && (
        <button type="button" onClick={onListen} className="self-start rounded-md border px-2.5 py-1 text-xs">
          Escuchar
        </button>
      )}
      {list.length > 0 && (
        <ol className="flex flex-col gap-2 text-sm">
          {list.map((c) => (
            <li key={`${c.n}-${c.sessionId}-${c.startMs}`}>
              <Link href={`/sessions/${c.sessionId}${c.startMs !== null ? `?t=${Math.floor(c.startMs / 1000)}` : ''}`} className="hover:underline">
                <span className="text-zinc-500">
                  [{c.n}] {c.sessionTitle}
                  {c.startMs !== null && ` · ${formatClock(c.startMs)}`}
                </span>{' '}
                {plainSnippet(c.snippet)}
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
