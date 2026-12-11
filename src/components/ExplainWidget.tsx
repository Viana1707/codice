import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square, Sparkles, Volume2, VolumeX, Settings } from 'lucide-react';
import {
  AiError,
  ExplanationFeedback,
  evaluateExplanation,
  hasAiKey,
  openAiSettings,
  transcribeAudio,
} from '../engine/aiClient';

interface ExplainWidgetProps {
  bookTitle: string;
  topic: string;
  prompt: string;
  reference: string;
  heading?: string;
  /** Modo controlado: usa o texto de fora (ex.: anotação Feynman do caderno) e esconde o editor próprio. */
  value?: string;
  onChange?: (next: string) => void;
}

const MAX_SECONDS = 180;

type Status = 'idle' | 'recording' | 'transcribing' | 'evaluating';

function feedbackToSpeech(f: ExplanationFeedback): string {
  const parts = [`Nota ${f.nota} de 5. ${f.resumo}`];
  if (f.acertos.length) parts.push(`Você acertou: ${f.acertos.join('. ')}.`);
  if (f.lacunas.length) parts.push(`Ficou faltando: ${f.lacunas.join('. ')}.`);
  if (f.equivocos.length) parts.push(`Atenção: ${f.equivocos.join('. ')}.`);
  if (f.perguntaSeguinte) parts.push(`Para pensar: ${f.perguntaSeguinte}`);
  return parts.join(' ');
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'].find((t) =>
    MediaRecorder.isTypeSupported(t)
  );
}

export const ExplainWidget: React.FC<ExplainWidgetProps> = ({
  bookTitle,
  topic,
  prompt,
  reference,
  heading,
  value,
  onChange,
}) => {
  const controlled = value !== undefined && onChange !== undefined;
  const [keyReady, setKeyReady] = useState(hasAiKey);
  const [ownText, setOwnText] = useState('');
  const text = controlled ? value : ownText;
  const setText = controlled ? onChange : setOwnText;
  const [status, setStatus] = useState<Status>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ExplanationFeedback | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const textRef = useRef(text);
  textRef.current = text;

  const canRecord = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && !!pickMimeType();
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    const sync = () => setKeyReady(hasAiKey());
    window.addEventListener('codice:ai-settings-changed', sync);
    return () => window.removeEventListener('codice:ai-settings-changed', sync);
  }, []);

  // Página nova: limpa tudo e libera o microfone.
  useEffect(() => {
    if (!controlled) setOwnText('');
    setFeedback(null);
    setError(null);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recorderRef.current?.state === 'recording' && recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (canSpeak) window.speechSynthesis.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, prompt, canSpeak]);

  const evaluate = async (explanation: string) => {
    if (explanation.trim().split(/\s+/).length < 5) {
      setError('Explique com pelo menos uma ou duas frases para a IA conseguir avaliar.');
      return;
    }
    setStatus('evaluating');
    setError(null);
    try {
      setFeedback(await evaluateExplanation({ bookTitle, topic, prompt, reference, explanation }));
    } catch (e) {
      setError(e instanceof AiError ? e.message : 'Algo deu errado ao falar com a IA.');
    } finally {
      setStatus('idle');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  };

  const startRecording = async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('Não consegui acessar o microfone. Permita o uso do microfone no navegador e tente de novo.');
      return;
    }
    streamRef.current = stream;
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' });
      if (blob.size < 2000) {
        setStatus('idle');
        setError('A gravação ficou curta demais. Segure um pouco mais e fale perto do microfone.');
        return;
      }
      setStatus('transcribing');
      try {
        const said = await transcribeAudio(blob);
        if (!said) {
          setStatus('idle');
          setError('Não entendi nada na gravação. Tente falar mais perto do microfone.');
          return;
        }
        const full = textRef.current.trim() ? `${textRef.current.trim()} ${said}` : said;
        setText(full);
        await evaluate(full);
      } catch (e) {
        setStatus('idle');
        setError(e instanceof AiError ? e.message : 'Falha ao transcrever o áudio.');
      }
    };
    recorderRef.current = recorder;
    recorder.start();
    setSeconds(0);
    setStatus('recording');
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_SECONDS) stopRecording();
        return s + 1;
      });
    }, 1000);
  };

  const toggleSpeech = () => {
    if (!feedback || !canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(feedbackToSpeech(feedback));
    u.lang = 'pt-BR';
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (voice) u.voice = voice;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  };

  const busy = status !== 'idle';
  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <section className={`explain-widget${controlled ? ' is-compact' : ''}`}>
      <div className="explain-head">
        <span className="pill pill-accent">
          <Sparkles size={13} />
          {heading ?? 'Explique com suas palavras'}
        </span>
        {feedback && <span className={`pill ${feedback.nota >= 4 ? 'pill-success' : ''}`}>Nota {feedback.nota}/5</span>}
      </div>

      {!controlled && <p className="explain-prompt">{prompt}</p>}

      {!keyReady ? (
        <div className="explain-setup">
          <p>
            {controlled
              ? 'Quer que a IA corrija sua explicação (por voz ou pelo texto acima)? Configure uma chave gratuita da Groq.'
              : 'Fale ou escreva sua explicação e receba uma correção da IA. Para isso, configure uma chave gratuita da Groq (leva 1 minuto).'}
          </p>
          <button className="btn btn-sm" onClick={openAiSettings}>
            <Settings size={14} />
            Configurar IA
          </button>
        </div>
      ) : (
        <>
          {!controlled && (
          <textarea
            className="textarea-clean"
            rows={4}
            value={text}
            disabled={busy}
            onChange={(e) => setText(e.target.value)}
            placeholder="Fale pelo microfone ou escreva aqui, como se ensinasse a alguém que nunca viu o assunto…"
            aria-label="Sua explicação"
          />
          )}
          <div className="explain-actions">
            {canRecord &&
              (status === 'recording' ? (
                <button className="btn btn-danger" onClick={stopRecording}>
                  <Square size={14} />
                  Parar e avaliar ({mmss})
                </button>
              ) : (
                <button className="btn" onClick={() => void startRecording()} disabled={busy}>
                  <Mic size={15} />
                  Falar
                </button>
              ))}
            <button className="btn btn-primary" onClick={() => void evaluate(text)} disabled={busy || !text.trim()}>
              {status === 'evaluating' || status === 'transcribing' ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <Sparkles size={15} />
              )}
              {status === 'transcribing' ? 'Transcrevendo…' : status === 'evaluating' ? 'Avaliando…' : 'Avaliar explicação'}
            </button>
            {status === 'recording' && <span className="explain-rec">● Gravando (até 3 min)</span>}
          </div>
        </>
      )}

      {error && (
        <p className="explain-error" role="alert">
          {error}
        </p>
      )}

      {feedback && (
        <div className="explain-feedback" role="status">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'flex-start' }}>
            <p style={{ margin: 0, fontWeight: 600 }}>{feedback.resumo}</p>
            {canSpeak && (
              <button className="btn btn-ghost btn-sm" onClick={toggleSpeech} title="Ouvir o retorno">
                {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                {speaking ? 'Parar' : 'Ouvir'}
              </button>
            )}
          </div>
          {feedback.acertos.length > 0 && (
            <div className="explain-list is-ok">
              <strong>O que você acertou</strong>
              <ul>{feedback.acertos.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          {feedback.lacunas.length > 0 && (
            <div className="explain-list is-gap">
              <strong>O que ficou faltando</strong>
              <ul>{feedback.lacunas.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          {feedback.equivocos.length > 0 && (
            <div className="explain-list is-bad">
              <strong>O que precisa corrigir</strong>
              <ul>{feedback.equivocos.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          )}
          {feedback.perguntaSeguinte && (
            <p className="explain-next">
              <strong>Para pensar:</strong> {feedback.perguntaSeguinte}
            </p>
          )}
        </div>
      )}
    </section>
  );
};
