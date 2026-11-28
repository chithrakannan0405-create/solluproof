import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowRight, AudioLines, CheckCircle2, Keyboard, Loader2, Mic, MicOff,
  RotateCcw, Sparkles, Square, Wand2,
} from 'lucide-react';
import type { Agreement, ClarifyQuestion, MissingField, ParsedDetails } from '@/lib/types';
import { emptyAgreement } from '@/lib/types';
import { useSpeechRecognition } from '@/lib/useSpeechRecognition';
import { analyzeWithAI } from '@/lib/aiClient';
import { buildClarifyQuestions, findMissing, parseAgreementText } from '@/lib/parser';
import { Waveform } from '@/components/Waveform';
import { makeReferenceId, normalizeDate } from '@/lib/format';

type Stage = 'capture' | 'analyzing' | 'clarify';

interface CreateFlowProps {
  onCreate: (a: Agreement) => void;
}

const ANSWER_TARGET: Record<MissingField, keyof ParsedDetails> = {
  firstParty: 'firstParty',
  secondParty: 'secondParty',
  service: 'service',
  totalAmount: 'totalAmount',
  deadline: 'deadline',
};

const DEMO_ANSWERS: Record<MissingField, string[]> = {
  firstParty: ['Ravi', 'the customer is Ravi'],
  secondParty: ['Kumar', 'the service provider is Kumar'],
  service: ['Electrical repair work', 'electrical repair work at home'],
  totalAmount: ['2000 rupees', 'total is 2000', 'two thousand'],
  deadline: ['30 November 2026', 'by 30th November 2026'],
};

function applyAnswer(answer: string, field: MissingField): Partial<ParsedDetails> {
  const target = ANSWER_TARGET[field];
  const text = answer.trim();
  if (!text) return {};
  if (target === 'totalAmount') {
    const parsed = parseAgreementText(`total payment is ${text}`);
    return parsed.totalAmount ? { totalAmount: parsed.totalAmount } : { totalAmount: text.replace(/[^\d]/g, '') };
  }
  if (target === 'deadline') {
    const parsed = parseAgreementText(`deadline is ${text}`);
    return parsed.deadline ? { deadline: parsed.deadline } : { deadline: normalizeDate(text) };
  }
  if (target === 'service') {
    const clean = text.replace(/^(the\s+)?(work|service)\s+(is|was)\s+/i, '').replace(/^is\s+/i, '');
    return { service: clean.charAt(0).toUpperCase() + clean.slice(1) };
  }
  if (target === 'firstParty') {
    const m = text.match(/(?:customer|first\s*party|client|owner)\s*(?:is\s+)?([A-Za-z\u0B80-\u0BFF]+(?:\s+[A-Za-z\u0B80-\u0BFF]+)?)/i);
    const name = m ? m[1] : text.replace(/^(it\s+is|i\s+am|my\s+name\s+is)\s+/i, '');
    return { firstParty: name.trim() };
  }
  const m = text.match(/(?:service\s*provider|second\s*party|vendor|contractor|worker)\s*(?:is\s+)?([A-Za-z\u0B80-\u0BFF]+(?:\s+[A-Za-z\u0B80-\u0BFF]+)?)/i);
  const name = m ? m[1] : text.replace(/^(it\s+is|i\s+am|my\s+name\s+is)\s+/i, '');
  return { secondParty: name.trim() };
}

export function CreateFlow({ onCreate }: CreateFlowProps) {
  const [stage, setStage] = useState<Stage>('capture');
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [mode, setMode] = useState<'voice' | 'text' | null>(null);
  const [manualText, setManualText] = useState('');
  const [editedText, setEditedText] = useState('');
  const [editingTranscript, setEditingTranscript] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiNotice, setAiNotice] = useState<'ai' | 'local' | null>(null);
  const [details, setDetails] = useState<ParsedDetails>({});
  const [clarifyIndex, setClarifyIndex] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');

  const speech = useSpeechRecognition(lang);
  const questions: ClarifyQuestion[] = useMemo(() => {
    const probe = emptyAgreement(editedText, lang);
    Object.assign(probe, details);
    return buildClarifyQuestions(probe);
  }, [editedText, lang, details]);
  const currentQuestion = questions[clarifyIndex];
  const speechDisabled = speech.support === 'unsupported';

  useEffect(() => {
    if (mode === 'voice' && speech.transcript && !editingTranscript) {
      setEditedText(speech.transcript);
    }
  }, [speech.transcript, mode, editingTranscript]);

  const reset = () => {
    speech.reset();
    setStage('capture');
    setMode(null);
    setManualText('');
    setEditedText('');
    setEditingTranscript(false);
    setAiNotice(null);
    setDetails({});
    setClarifyIndex(0);
    setTypedAnswer('');
  };

  const analyze = async () => {
    const text = (editedText || manualText).trim();
    if (text.length < 10) {
      speech.setError('Please speak or type a bit more detail about the agreement first.');
      return;
    }
    setEditingTranscript(false);
    setAnalyzing(true);
    setStage('analyzing');
    setAiNotice(null);

    let localParsed = parseAgreementText(text);
    const ai = await analyzeWithAI(text, lang);
    let source: 'ai' | 'local' = 'local';
    if (ai) {
      source = 'ai';
      // prefer AI values, fall back to local parse for anything AI left blank
      localParsed = { ...localParsed, ...Object.fromEntries(Object.entries(ai).filter(([, v]) => v)) } as ParsedDetails;
    }
    setDetails(localParsed);
    setAiNotice(source);
    setAnalyzing(false);
    setStage('clarify');
  };

  const finalize = (finalDetails: ParsedDetails) => {
    const a = emptyAgreement(editedText || manualText, lang, mode === 'voice' ? 'voice' : 'text');
    a.referenceId = makeReferenceId(a.id);
    a.firstParty = finalDetails.firstParty || '';
    a.secondParty = finalDetails.secondParty || '';
    a.service = finalDetails.service || '';
    a.totalAmount = finalDetails.totalAmount || '';
    a.advance = finalDetails.advance || '';
    a.remaining = finalDetails.remaining || '';
    a.startDate = finalDetails.startDate || '';
    a.deadline = finalDetails.deadline || '';
    a.firstPartyResponsibilities = finalDetails.firstPartyResponsibilities || '';
    a.secondPartyResponsibilities = finalDetails.secondPartyResponsibilities || '';
    a.conditions = finalDetails.conditions || '';
    onCreate(a);
  };

  const answerCurrent = (answer: string) => {
    if (!currentQuestion) return;
    const patch = applyAnswer(answer, currentQuestion.field);
    const next = { ...details, ...patch };
    setDetails(next);
    setTypedAnswer('');
    setClarifyIndex((i) => i + 1);
  };

  // ---- Capture stage ----
  if (stage === 'capture') {
    return (
      <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
        <header className="text-center">
          <h1 className="font-serif text-3xl text-white sm:text-4xl">Record Your Agreement</h1>
          <p className="mt-2 text-sm text-slate-400">
            Speak naturally, or type it out. You will review everything before it is saved.
          </p>
        </header>

        {/* Language + mode */}
        <div className="glass flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="label-text">Language</span>
            <div className="flex overflow-hidden rounded-lg border border-white/10">
              {(['en', 'ta'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-4 py-1.5 text-xs font-semibold transition-colors ${
                    lang === l ? 'bg-electric-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {l === 'en' ? 'English' : 'தமிழ்'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="label-text">Input</span>
            <div className="flex overflow-hidden rounded-lg border border-white/10">
              <button
                onClick={() => setMode('voice')}
                disabled={speechDisabled}
                className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold transition-colors disabled:opacity-30 ${
                  mode === 'voice' ? 'bg-electric-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Mic size={13} /> Voice
              </button>
              <button
                onClick={() => setMode('text')}
                className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'text' ? 'bg-electric-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Keyboard size={13} /> Type
              </button>
            </div>
          </div>
        </div>

        {speechDisabled && (
          <div className="glass flex items-start gap-3 border-amber-400/20 bg-amber-500/[0.06] p-4">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-400" />
            <p className="text-[13px] leading-relaxed text-amber-200/90">
              Voice recognition is not available in this browser. Please use a recent Chrome or Edge browser for
              speech input, or choose <strong>Type</strong> to enter your agreement as text — every other feature
              works exactly the same.
            </p>
          </div>
        )}
        {!speechDisabled && mode === 'voice' && speech.support === 'checking' && (
          <p className="text-center text-xs text-slate-500">Checking microphone support…</p>
        )}

        {/* Voice mode */}
        {mode === 'voice' && !speechDisabled && (
          <div className="glass flex flex-col items-center gap-6 p-8">
            <div className="relative flex items-center justify-center">
              {speech.listening && (
                <>
                  <span className="absolute h-20 w-20 animate-pulse-ring rounded-full bg-electric-500/40" />
                  <span className="absolute h-20 w-20 animate-pulse-ring rounded-full bg-violet-500/30 [animation-delay:0.6s]" />
                </>
              )}
              <button
                onClick={speech.listening ? speech.stop : speech.start}
                className={`relative flex h-20 w-20 items-center justify-center rounded-full transition-all duration-300 ${
                  speech.listening
                    ? 'bg-gradient-to-br from-rose-500 to-rose-600 shadow-[0_0_50px_rgba(244,63,94,0.4)]'
                    : 'bg-gradient-to-br from-electric-500 to-violet-600 shadow-glow hover:scale-105'
                }`}
                aria-label={speech.listening ? 'Stop recording' : 'Start recording'}
              >
                {speech.listening ? <Square size={26} className="text-white" /> : <Mic size={28} className="text-white" />}
              </button>
            </div>
            <Waveform active={speech.listening} level={0.8} />
            <p className="text-xs text-slate-500">
              {speech.listening ? 'Listening… speak naturally about the agreement.' : 'Tap the microphone and describe the agreement.'}
            </p>
            {speech.error && (
              <div className="flex w-full items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-400" />
                <p className="text-[13px] text-rose-200">{speech.error}</p>
              </div>
            )}
          </div>
        )}

        {/* Transcript / manual text */}
        <div className="glass p-6">
          <div className="mb-3 flex items-center justify-between">
            <label className="label-text flex items-center gap-2">
              <AudioLines size={14} className="text-electric-400" />
              {mode === 'voice' && !speechDisabled ? 'Transcription' : 'Your agreement in words'}
            </label>
            {mode === 'voice' && !speechDisabled && editedText && (
              <button
                onClick={() => setEditingTranscript((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-semibold text-electric-400 hover:text-electric-300"
              >
                <Wand2 size={13} />
                {editingTranscript ? 'Done editing' : 'Edit text'}
              </button>
            )}
          </div>
          {editingTranscript ? (
            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              rows={6}
              className="input-field resize-y font-mono text-[13px] leading-relaxed"
              placeholder="Correct any words the microphone may have misheard…"
            />
          ) : editedText ? (
            <p className="rounded-xl border border-white/10 bg-white/[0.04] p-4 font-mono text-[13px] leading-relaxed text-slate-200">
              {editedText}
              {speech.listening && <span className="ml-1 inline-block h-4 w-[2px] animate-pulse bg-electric-400 align-middle" />}
              {speech.interim && <span className="text-slate-500"> {speech.interim}</span>}
            </p>
          ) : (
            <textarea
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              rows={6}
              className="input-field resize-y leading-relaxed"
              placeholder={
                lang === 'ta'
                  ? 'உடன்படிக்கையை விவரிக்கவும். உதாரணம்: ரவி மற்றும் குமார் மின்சார பழுது வேலைக்கு சம்மதித்தனர்…'
                  : 'Describe the agreement. Example: "This agreement is between Ravi and Kumar for electrical repair. Total payment is 2000 rupees, advance 500, work must be completed by 30 November 2026…"'
              }
            />
          )}
          {mode === 'voice' && !speechDisabled && speech.transcript && editedText !== speech.transcript && !editingTranscript && (
            <p className="mt-2 text-[11px] text-slate-500">Edited text will be used. Tap “Edit text” to adjust further.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => { reset(); setMode(null); }}
            className="btn-secondary"
            disabled={analyzing}
          >
            <RotateCcw size={15} /> Start over
          </button>
          <button
            onClick={analyze}
            disabled={analyzing || (editedText || manualText).trim().length < 10}
            className="btn-primary px-6 py-3 text-[15px]"
          >
            <Sparkles size={17} />
            Analyze Agreement
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  // ---- Analyzing stage ----
  if (stage === 'analyzing') {
    return (
      <div className="animate-fade-up mx-auto flex max-w-2xl flex-col items-center gap-6 py-24 text-center">
        <div className="relative">
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-electric-500/30" />
          <div className="glass flex h-20 w-20 items-center justify-center rounded-full">
            <Loader2 size={30} className="animate-spin text-electric-400" />
          </div>
        </div>
        <div>
          <h2 className="font-serif text-2xl text-white">Reading your agreement…</h2>
          <p className="mt-2 text-sm text-slate-400">Pulling out names, amounts, dates and responsibilities.</p>
        </div>
        <Waveform active level={0.6} />
      </div>
    );
  }

  // ---- Clarify stage ----
  const allAnswered = !currentQuestion;
  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <header className="text-center">
        <span className="chip border border-violet-500/30 bg-violet-500/10 text-violet-300">
          <Sparkles size={12} />
          Step 2 of 3 · Smart check
        </span>
        <h1 className="mt-3 font-serif text-3xl text-white sm:text-4xl">
          {allAnswered ? 'Everything needed is captured' : 'A few quick questions'}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          {allAnswered
            ? 'All key details were found. Continue to review the full document.'
            : 'Answer by voice or text. SolluProof fills in only what you actually said — it never invents details.'}
        </p>
      </header>

      <div className="glass flex items-center justify-between gap-3 p-4 text-xs text-slate-400">
        <span className="flex items-center gap-2">
          {aiNotice === 'ai' ? (
            <>
              <Sparkles size={14} className="text-violet-400" />
              Analyzed with AI (Gemini via secure server)
            </>
          ) : (
            <>
              <CheckCircle2 size={14} className="text-emerald-400" />
              Analyzed with the built-in offline engine — works without any external service.
            </>
          )}
        </span>
        <button onClick={reset} className="btn-secondary px-3 py-1.5 text-xs">
          <RotateCcw size={12} /> Start over
        </button>
      </div>

      {currentQuestion ? (
        <div className="glass p-6 sm:p-8">
          <p className="label-text">Question {clarifyIndex + 1} of {questions.length}</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{currentQuestion.question}</h2>

          {/* Voice answer */}
          {!speechDisabled ? (
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={speech.listening ? speech.stop : speech.start}
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-all ${
                    speech.listening
                      ? 'bg-rose-600 shadow-[0_0_30px_rgba(244,63,94,0.35)]'
                      : 'bg-gradient-to-br from-electric-500 to-violet-600 shadow-glow hover:scale-105'
                  }`}
                  aria-label={speech.listening ? 'Stop' : 'Answer by voice'}
                >
                  {speech.listening ? <Square size={17} className="text-white" /> : <Mic size={19} className="text-white" />}
                </button>
                <Waveform active={speech.listening} level={0.7} />
              </div>
              {speech.transcript && (
                <p className="mt-3 rounded-lg bg-white/[0.04] p-3 font-mono text-[13px] text-slate-200">
                  {speech.transcript}
                  {speech.interim && <span className="text-slate-500"> {speech.interim}</span>}
                </p>
              )}
            </div>
          ) : (
            <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/[0.06] p-3">
              <MicOff size={15} className="mt-0.5 text-amber-400" />
              <p className="text-[13px] text-amber-200/90">Voice input is not available in this browser — please type your answer below.</p>
            </div>
          )}

          {/* Typed answer */}
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (typedAnswer.trim()) answerCurrent(typedAnswer);
              else if (speech.transcript) answerCurrent(speech.transcript);
            }}
          >
            <input
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              className="input-field flex-1"
              placeholder="…or type your answer here"
            />
            <button type="submit" className="btn-primary shrink-0">
              <ArrowRight size={16} /> Answer
            </button>
          </form>

          <button
            onClick={() => answerCurrent(speech.transcript || typedAnswer)}
            disabled={!speech.transcript && !typedAnswer.trim()}
            className="btn-secondary mt-3 w-full"
          >
            <CheckCircle2 size={15} /> Use this answer
          </button>

          {/* Demo hint */}
          <div className="mt-6 rounded-xl border border-electric-500/20 bg-electric-500/[0.06] p-4">
            <p className="text-xs font-semibold text-electric-300">Try a sample answer:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DEMO_ANSWERS[currentQuestion.field].map((sample) => (
                <button
                  key={sample}
                  onClick={() => answerCurrent(sample)}
                  className="chip border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-electric-500/20 hover:text-white"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-400" />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-white">Extracted so far</h2>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  ['First party', details.firstParty],
                  ['Second party', details.secondParty],
                  ['Service', details.service],
                  ['Total amount', details.totalAmount],
                  ['Deadline', details.deadline],
                  ['Advance', details.advance],
                ].map(([k, v]) => (
                  <div key={k as string} className="rounded-lg bg-white/[0.04] p-3">
                    <dt className="label-text">{k}</dt>
                    <dd className="mt-0.5 truncate text-sm text-slate-200">{v ? String(v) : '—'}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => setClarifyIndex(0)}
                  className="btn-secondary"
                  disabled={questions.length === 0}
                >
                  Re-check questions
                </button>
                <button onClick={() => finalize(details)} className="btn-primary px-6">
                  <ArrowRight size={16} /> Review the document
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
