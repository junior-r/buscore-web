'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { Mic, SendHorizontal, Sparkles, Volume2 } from 'lucide-react';
import { formatClock } from '@/shared/lib';
import { Button, Notice } from '@/shared/ui';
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
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 sm:p-4">
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={2}
          placeholder="¿Qué habilita el VCORE? ¿Cómo mido un MOSFET en corto?"
          aria-label="Pregunta"
          className="w-full resize-none bg-transparent px-1 text-base text-ink placeholder:text-muted/70 focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={busy}
            onPointerDown={() => void startRecording()}
            onPointerUp={stopRecording}
            onPointerLeave={stopRecording}
            onContextMenu={(e) => e.preventDefault()}
            aria-pressed={recording}
            className={`step inline-flex h-11 touch-none select-none items-center gap-2 rounded-full px-4 text-sm font-medium disabled:opacity-50 ${
              recording ? 'animate-ring bg-danger text-white' : 'bg-surface-2 text-ink hover:bg-accent-soft hover:text-accent-strong'
            }`}
          >
            <Mic className="size-4" aria-hidden />
            {recording ? 'Grabando… suelta para enviar' : 'Mantén para hablar'}
          </button>
          <Button type="submit" loading={busy} disabled={question.trim().length < 3} icon={busy ? undefined : <SendHorizontal className="size-4" aria-hidden />}>
            Preguntar
          </Button>
        </div>
      </form>
      {!answer && !busy && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((sq) => (
            <button key={sq} type="button" onClick={() => { setQuestion(sq); text.mutate(sq); }} className="step rounded-full border border-line bg-surface px-3 py-2 text-sm text-muted hover:border-accent hover:text-ink">
              {sq}
            </button>
          ))}
        </div>
      )}
      {busy && (
        <div role="status" className="flex items-center gap-3 text-sm text-muted">
          <span className="flex gap-1" aria-hidden>
            <span className="size-2 animate-bounce rounded-full bg-accent [animation-delay:-0.3s]" />
            <span className="size-2 animate-bounce rounded-full bg-accent [animation-delay:-0.15s]" />
            <span className="size-2 animate-bounce rounded-full bg-accent" />
          </span>
          Buscando en tus clases…
        </div>
      )}
      {notice && <Notice tone="warn">{notice}</Notice>}
      {(text.error || (voice.error && !notice)) && <Notice tone="danger">No se pudo responder.</Notice>}
      {answer && <AnswerView answer={answer} onListen={() => play(answer)} />}
    </div>
  );
}

const SUGGESTIONS = ['¿Qué es el VCORE?', '¿Cómo mido un MOSFET en corto?', '¿Cuál es la secuencia de encendido?'];

function AnswerView({ answer, onListen }: { answer: Answer; onListen: () => void }) {
  const list = answer.mode === 'ANSWER' ? answer.citations : answer.excerpts;
  return (
    <section className="flex animate-enter flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6" aria-label="Respuesta">
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Sparkles className="size-4" aria-hidden /> Respuesta
        </span>
        {(answer.short || answer.spokenText || list.length > 0) && (
          <Button variant="soft" size="sm" onClick={onListen} icon={<Volume2 className="size-4" aria-hidden />}>
            Escuchar
          </Button>
        )}
      </div>
      {answer.transcript && <p className="text-sm text-muted">Escuché: «{answer.transcript}»</p>}
      {answer.mode === 'ANSWER' && <p className="text-lg leading-relaxed">{answer.answer}</p>}
      {answer.mode === 'NOT_COVERED' && <p className="text-lg">No encontré eso en tus clases.</p>}
      {answer.mode === 'EXCERPTS_ONLY' && <Notice tone="warn">{answer.degradedReason ?? 'Sin respuesta generada.'} Estos son los momentos más relevantes:</Notice>}
      {list.length > 0 && (
        <ol className="flex flex-col gap-2 border-t border-line pt-4">
          {list.map((c) => (
            <li key={`${c.n}-${c.sessionId}-${c.startMs}`}>
              <Link href={`/sessions/${c.sessionId}${c.startMs !== null ? `?t=${Math.floor(c.startMs / 1000)}` : ''}`} className="group flex gap-3 rounded-lg p-2 text-sm transition-colors hover:bg-surface-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-strong">{c.n}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-xs text-muted">
                    {c.sessionTitle}
                    {c.startMs !== null && <span className="font-mono text-accent"> · {formatClock(c.startMs)}</span>}
                  </span>
                  <span className="line-clamp-2">{plainSnippet(c.snippet)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
