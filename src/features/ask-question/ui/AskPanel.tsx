'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useRef, useState, type FormEvent } from 'react';
import { Mic, SendHorizontal, Sparkles, Volume2 } from 'lucide-react';
import { formatClock } from '@/shared/lib';
import { Button, Notice, notify } from '@/shared/ui';
import { askText, askVoice, type QaResult, type VoiceAnswer } from '../api/ask';
import { MAX_CLIP_MS, pickMimeType, plainSnippet } from '../model/recorder';

type Answer = QaResult & Partial<Pick<VoiceAnswer, 'transcript' | 'audioUrl' | 'spokenText'>>;

/** Reads `text` with the browser's own TTS (fallback when the server has no audio). */
function speakLocally(text: string, lang: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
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
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const t = useTranslations('ask');
  const lang = t('speechLang');

  const play = (a: Answer) => {
    if (a.audioUrl) {
      audio.current?.pause();
      audio.current = new Audio(a.audioUrl);
      audio.current.play().catch(() => a.spokenText && speakLocally(a.spokenText, lang));
    } else {
      const text = a.spokenText ?? a.short ?? (a.excerpts[0] ? plainSnippet(a.excerpts[0].snippet) : null);
      if (text) speakLocally(text, lang);
    }
  };

  // Failures (incl. LIVE_ENGINE_UNAVAILABLE → "type your question") go to the global toast by code.
  const text = useMutation({ mutationFn: askText, meta: { errorContext: 'ask' }, onSuccess: (r) => setAnswer(r) });
  const voice = useMutation({
    mutationFn: askVoice,
    meta: { errorContext: 'ask' },
    onSuccess: (r) => {
      setAnswer(r);
      setQuestion(r.transcript);
      play(r);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (question.trim().length >= 3) text.mutate(question.trim());
  };

  const startRecording = async () => {
    const mimeType = pickMimeType((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
    if (!mimeType || !navigator.mediaDevices) return void notify('warn', t('noRecorder'));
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
      notify('warn', t('noMic'));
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
          placeholder={t('placeholder')}
          aria-label={t('label')}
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
            {recording ? t('recording') : t('holdToTalk')}
          </button>
          <Button type="submit" loading={busy} disabled={question.trim().length < 3} icon={busy ? undefined : <SendHorizontal className="size-4" aria-hidden />}>
            {t('submit')}
          </Button>
        </div>
      </form>
      {!answer && !busy && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((key) => (
            <button key={key} type="button" onClick={() => { const sq = t(key); setQuestion(sq); text.mutate(sq); }} className="step rounded-full border border-line bg-surface px-3 py-2 text-sm text-muted hover:border-accent hover:text-ink">
              {t(key)}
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
          {t('thinking')}
        </div>
      )}
      {answer && <AnswerView answer={answer} onListen={() => play(answer)} />}
    </div>
  );
}

const SUGGESTIONS = ['suggestion1', 'suggestion2', 'suggestion3'] as const;

function AnswerView({ answer, onListen }: { answer: Answer; onListen: () => void }) {
  const t = useTranslations('ask');
  const list = answer.mode === 'ANSWER' ? answer.citations : answer.excerpts;
  return (
    <section className="flex animate-enter flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6" aria-label={t('answer')}>
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-accent">
          <Sparkles className="size-4" aria-hidden /> {t('answer')}
        </span>
        {(answer.short || answer.spokenText || list.length > 0) && (
          <Button variant="soft" size="sm" onClick={onListen} icon={<Volume2 className="size-4" aria-hidden />}>
            {t('listen')}
          </Button>
        )}
      </div>
      {answer.transcript && <p className="text-sm text-muted">{t('heard', { text: answer.transcript })}</p>}
      {answer.mode === 'ANSWER' && <p className="text-lg leading-relaxed">{answer.answer}</p>}
      {answer.mode === 'NOT_COVERED' && <p className="text-lg">{t('notCovered')}</p>}
      {answer.mode === 'EXCERPTS_ONLY' && <Notice tone="warn">{t('excerptsIntro', { reason: answer.degradedReason ?? t('noAnswer') })}</Notice>}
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
