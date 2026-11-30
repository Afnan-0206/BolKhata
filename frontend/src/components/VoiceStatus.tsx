import { AlertCircle, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEMO_VOICE_SCENARIOS } from '../data/demoData';
import {
  DemoVoiceScenarioId,
  PendingVoiceDraft,
  VoiceErrorInfo,
  VoiceFlowState,
  VoiceSuccessInfo,
} from '../types';
import { TransactionPreview } from './TransactionPreview';
import { AIVoiceInput } from '@/components/ui/ai-voice-input';
import { SpeechLanguage } from '@/hooks/useVoiceRecorder';

const SPEECH_LANGUAGES: Array<{ id: SpeechLanguage; label: string }> = [
  { id: 'hi-IN', label: 'Hindi' },
  { id: 'en-IN', label: 'English' },
  { id: 'kn-IN', label: 'Kannada' },
  { id: 'ta-IN', label: 'Tamil' },
];

interface VoiceStatusProps {
  flowState: VoiceFlowState;
  liveTranscript: string;
  speechSupported: boolean;
  speechLanguage: SpeechLanguage;
  onSelectLanguage: (lang: SpeechLanguage) => void;
  selectedScenario: DemoVoiceScenarioId;
  onSelectScenario: (id: DemoVoiceScenarioId) => void;
  pendingDraft: PendingVoiceDraft | null;
  errorInfo: VoiceErrorInfo | null;
  successInfo: VoiceSuccessInfo | null;
  isSubmitting: boolean;
  onPressStart: () => void;
  onPressEnd: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onResolveCustomer: (customerId: string) => void;
  onResolveAmount: (amount: number) => void;
  onOpenCustomer: (customerId: string) => void;
  onReset: () => void;
}

export function VoiceStatus({
  flowState,
  liveTranscript,
  speechSupported,
  speechLanguage,
  onSelectLanguage,
  selectedScenario,
  onSelectScenario,
  pendingDraft,
  errorInfo,
  successInfo,
  isSubmitting,
  onPressStart,
  onPressEnd,
  onConfirm,
  onCancel,
  onResolveCustomer,
  onResolveAmount,
  onOpenCustomer,
  onReset,
}: VoiceStatusProps) {
  const [amountInput, setAmountInput] = useState<string>('');

  useEffect(() => {
    if (errorInfo?.code === 'CONFIRM_AMOUNT' && errorInfo.partialDraft?.suggestedAmount) {
      setAmountInput(String(errorInfo.partialDraft.suggestedAmount));
    }
  }, [errorInfo]);

  const pipelineStep =
    flowState === 'listening'
      ? 1
      : flowState === 'processing'
        ? 2
        : flowState === 'confirmation' || flowState === 'balance_inquiry' || flowState === 'error'
          ? 3
          : flowState === 'success'
            ? 4
            : 0;

  return (
    <section
      className="voice-stage flex-1 justify-between !mb-0 !rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
      aria-label="Voice ledger entry"
    >
      {/* Controlled Voice-Loop State Machine Strip */}
      <div className="w-full flex flex-wrap items-center justify-center gap-1 sm:gap-2 pb-3 mb-2 border-b border-white/[0.06] shrink-0">
        {[
          { step: 1, label: 'Listen' },
          { step: 2, label: 'Understand' },
          { step: 3, label: 'Confirm' },
          { step: 4, label: 'Saved' },
        ].map((item, idx) => {
          const isCurrent = pipelineStep === item.step;
          const isDone = pipelineStep > item.step;
          return (
            <div key={item.step} className="flex items-center gap-1.5 sm:gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono transition-colors ${
                  isCurrent
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : isDone
                      ? 'bg-white/[0.06] text-zinc-300'
                      : 'text-zinc-500'
                }`}
              >
                <span>{item.step}.</span>
                <span>{item.label}</span>
              </span>
              {idx < 3 && (
                <span className="text-zinc-700 text-xs select-none" aria-hidden="true">
                  &rarr;
                </span>
              )}
            </div>
          );
        })}
      </div>
      {(flowState === 'idle' || flowState === 'listening') && (
        <>
          <AIVoiceInput
            onStart={onPressStart}
            onStop={() => onPressEnd()}
          />

          {flowState === 'idle' && (
            <>
              <h1 className="voice-title">Bolkar likhein</h1>
              <p className="voice-subtitle">Mic par click karke bolna shuru karein</p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1 mb-1">
                {SPEECH_LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => onSelectLanguage(lang.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                      speechLanguage === lang.id
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-zinc-500">
                {speechSupported
                  ? 'Local browser Speech-to-Text active'
                  : 'Demo voice mode (Web Speech API unavailable in this browser)'}
              </p>

              <div className="demo-controls">
                <p className="demo-controls-label">
                  Or pick a sample phrase (used if no mic speech is detected):
                </p>
                <div className="demo-chips" role="group" aria-label="Demo voice scenarios">
                  {DEMO_VOICE_SCENARIOS.map((scenario) => (
                    <button
                      key={scenario.id}
                      type="button"
                      className={`demo-chip ${selectedScenario === scenario.id ? 'is-selected' : ''}`}
                      onClick={() => onSelectScenario(scenario.id)}
                    >
                      {scenario.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {flowState === 'listening' && (
            <div aria-live="polite" className="w-full max-w-md mx-auto">
              <h2 className="voice-title">Sun rahe hain...</h2>
              <p className="voice-subtitle">
                {liveTranscript ? (
                  <span className="inline-block mt-1 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-zinc-100 text-sm">
                    &ldquo;{liveTranscript}&rdquo;
                  </span>
                ) : (
                  'Bolne ke baad stop icon par click karein'
                )}
              </p>
            </div>
          )}
        </>
      )}

      {flowState === 'processing' && (
        <div aria-live="polite">
          <div className="processing-indicator" role="progressbar" aria-label="Processing speech">
            <div className="processing-bar" />
          </div>
          <h2 className="voice-title">Samajh rahe hain...</h2>
          <p className="voice-subtitle">Kripya intezaar karein</p>
        </div>
      )}

      {flowState === 'confirmation' && pendingDraft && (
        <TransactionPreview
          draft={pendingDraft}
          isSubmitting={isSubmitting}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      )}

      {flowState === 'balance_inquiry' && pendingDraft && (
        <div className="voice-panel" aria-live="polite">
          <div className="voice-transcript">&ldquo;{pendingDraft.transcript}&rdquo;</div>
          <div className="state-box">
            <div className="state-icon is-success" aria-hidden="true">
              <HelpCircle size={28} />
            </div>
            <h2 className="voice-title" style={{ marginBottom: 4 }}>
              {pendingDraft.customerName}
            </h2>
            <p className="voice-subtitle" style={{ marginBottom: 6 }}>
              {pendingDraft.confirmationPrompt}
            </p>
            <div
              className="balance-primary-value tabular-nums"
              style={{ marginBottom: 18, color: 'var(--accent-primary)' }}
            >
              ₹{pendingDraft.currentOutstanding.toLocaleString('en-IN')}
            </div>
            <div className="action-row" style={{ width: '100%' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenCustomer(pendingDraft.customerId)}
              >
                Khata dekhein
              </button>
              <button type="button" className="btn btn-secondary" onClick={onReset}>
                Naya entry bolein
              </button>
            </div>
          </div>
        </div>
      )}

      {flowState === 'success' && successInfo && (
        <div className="voice-panel" aria-live="polite">
          <div className="state-box">
            <div className="state-icon is-success" aria-hidden="true">
              <CheckCircle2 size={30} />
            </div>
            <h2 className="voice-title">{successInfo.message}</h2>
            <p className="voice-subtitle" style={{ marginBottom: 8 }}>
              {successInfo.customerName} &mdash;{' '}
              <strong className="tabular-nums">
                {successInfo.type === 'credit' ? '+' : '−'}₹
                {successInfo.amount.toLocaleString('en-IN')}
              </strong>
            </p>
            <p
              style={{
                fontSize: '0.875rem',
                color: 'var(--text-secondary)',
                marginBottom: 18,
              }}
            >
              Updated balance:{' '}
              <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
                ₹{successInfo.updatedBalance.toLocaleString('en-IN')}
              </strong>
            </p>
            <div className="action-row" style={{ width: '100%' }}>
              <button type="button" className="btn btn-primary" onClick={onReset}>
                Ek aur entry bolein
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onOpenCustomer(successInfo.customerId)}
              >
                Customer khata
              </button>
            </div>
          </div>
        </div>
      )}

      {flowState === 'error' && errorInfo && (
        <div className="voice-panel" aria-live="polite">
          {errorInfo.transcript && (
            <div className="voice-transcript">&ldquo;{errorInfo.transcript}&rdquo;</div>
          )}
          <div className="state-box">
            <div
              className={`state-icon ${
                errorInfo.code === 'UNCLEAR_SPEECH' || errorInfo.code === 'GENERIC'
                  ? 'is-error'
                  : 'is-warning'
              }`}
              aria-hidden="true"
            >
              <AlertCircle size={28} />
            </div>
            <h2 className="voice-title" style={{ fontSize: '1.1875rem', marginBottom: 14 }}>
              {errorInfo.message}
            </h2>

            {errorInfo.code === 'AMBIGUOUS_CUSTOMER' && errorInfo.candidates && (
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                {errorInfo.candidates.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    className="btn btn-secondary"
                    style={{ justifyContent: 'space-between', width: '100%' }}
                    onClick={() => onResolveCustomer(candidate.id)}
                  >
                    <span>
                      <strong>{candidate.name}</strong>
                      {candidate.tag ? ` (${candidate.tag})` : ''}
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      ₹{candidate.outstanding.toLocaleString('en-IN')}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {errorInfo.code === 'CONFIRM_AMOUNT' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(amountInput);
                  if (parsed > 0) onResolveAmount(parsed);
                }}
                style={{ width: '100%', marginBottom: 12 }}
              >
                <label htmlFor="confirm-amount-input" className="field-label" style={{ textAlign: 'left' }}>
                  Amount (₹)
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="confirm-amount-input"
                    type="number"
                    min="1"
                    step="1"
                    className="text-input tabular-nums"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }}>
                    Confirm
                  </button>
                </div>
              </form>
            )}

            <button type="button" className="btn btn-secondary" onClick={onReset}>
              <RotateCcw size={17} aria-hidden="true" />
              <span>Ek baar phir bolein</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
