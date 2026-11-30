import { useCallback, useRef, useState } from 'react';
import { voiceService } from '../services/voiceService';
import {
  DemoVoiceScenarioId,
  PendingVoiceDraft,
  VoiceErrorInfo,
  VoiceFlowState,
  VoiceSuccessInfo,
} from '../types';
import { SpeechLanguage, useVoiceRecorder } from './useVoiceRecorder';

interface UseVoiceFlowOptions {
  onLedgerUpdated: () => Promise<void> | void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
  onSpeak?: (text: string) => void;
}

export function useVoiceFlow({ onLedgerUpdated, onToast, onSpeak }: UseVoiceFlowOptions) {
  const [flowState, setFlowState] = useState<VoiceFlowState>('idle');
  const [selectedScenario, setSelectedScenario] = useState<DemoVoiceScenarioId>('credit_ramesh');
  const [speechLanguage, setSpeechLanguage] = useState<SpeechLanguage>('hi-IN');
  const [pendingDraft, setPendingDraft] = useState<PendingVoiceDraft | null>(null);
  const [errorInfo, setErrorInfo] = useState<VoiceErrorInfo | null>(null);
  const [successInfo, setSuccessInfo] = useState<VoiceSuccessInfo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPressActiveRef = useRef(false);
  const {
    audioLevels,
    liveTranscript,
    speechSupported,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useVoiceRecorder();

  const reset = useCallback(() => {
    cancelRecording();
    isPressActiveRef.current = false;
    setFlowState('idle');
    setPendingDraft(null);
    setErrorInfo(null);
    setSuccessInfo(null);
    setIsSubmitting(false);
  }, [cancelRecording]);

  const startListening = useCallback(async () => {
    if (flowState === 'processing' || isSubmitting || isPressActiveRef.current) return;
    isPressActiveRef.current = true;
    setErrorInfo(null);
    setSuccessInfo(null);
    setPendingDraft(null);
    setFlowState('listening');
    await startRecording(speechLanguage);
  }, [flowState, isSubmitting, speechLanguage, startRecording]);

  const stopListeningAndProcess = useCallback(async () => {
    if (!isPressActiveRef.current) return;
    isPressActiveRef.current = false;
    setFlowState('processing');
    setIsSubmitting(true);

    try {
      const { audioBlob, transcript } = await stopRecording();
      const result = await voiceService.submitAudio(audioBlob, selectedScenario, transcript);

      if (result.ok) {
        setPendingDraft(result.draft);
        onSpeak?.(result.draft.confirmationPrompt);
        if (result.draft.intent === 'balance_inquiry') {
          setFlowState('balance_inquiry');
        } else {
          setFlowState('confirmation');
        }
      } else {
        setErrorInfo(result.error);
        onSpeak?.(result.error.message);
        setFlowState('error');
      }
    } catch {
      setErrorInfo({
        code: 'GENERIC',
        message: 'Awaaz samajh nahi aayi. Ek baar phir boliye.',
      });
      setFlowState('error');
    } finally {
      setIsSubmitting(false);
    }
  }, [onSpeak, selectedScenario, stopRecording]);

  const confirmDraft = useCallback(async () => {
    if (!pendingDraft || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const info = await voiceService.confirmTransaction(pendingDraft);
      setSuccessInfo(info);
      setPendingDraft(null);
      setFlowState('success');
      onSpeak?.(info.message);
      await onLedgerUpdated();
      onToast('success', `${info.customerName} — ₹${info.amount.toLocaleString('en-IN')} saved`);
    } catch {
      onToast('error', 'Entry save nahi ho saki. Dobara koshish karein.');
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, onLedgerUpdated, onSpeak, onToast, pendingDraft]);

  const cancelDraft = useCallback(async () => {
    if (pendingDraft) {
      await voiceService.cancelTransaction(pendingDraft.draftId);
    }
    reset();
  }, [pendingDraft, reset]);

  const resolveCustomerChoice = useCallback(
    (customerId: string) => {
      if (!errorInfo) return;
      const draft = voiceService.resolveAmbiguousCustomer(errorInfo, customerId);
      setErrorInfo(null);
      setPendingDraft(draft);
      setFlowState('confirmation');
    },
    [errorInfo],
  );

  const resolveAmountChoice = useCallback(
    (amount: number) => {
      if (!errorInfo || !Number.isFinite(amount) || amount <= 0) return;
      const draft = voiceService.resolveConfirmAmount(errorInfo, amount);
      setErrorInfo(null);
      setPendingDraft(draft);
      setFlowState('confirmation');
    },
    [errorInfo],
  );

  return {
    flowState,
    audioLevels,
    liveTranscript,
    speechSupported,
    speechLanguage,
    setSpeechLanguage,
    selectedScenario,
    setSelectedScenario,
    pendingDraft,
    errorInfo,
    successInfo,
    isSubmitting,
    startListening,
    stopListeningAndProcess,
    confirmDraft,
    cancelDraft,
    resolveCustomerChoice,
    resolveAmountChoice,
    reset,
  };
}
