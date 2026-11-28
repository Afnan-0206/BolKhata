import {
  DemoVoiceScenarioId,
  PendingVoiceDraft,
  VoiceErrorInfo,
  VoiceSuccessInfo,
} from '../types';
import { getCustomersSnapshot, ledgerService } from './ledgerService';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type VoiceSubmitResult =
  | { ok: true; draft: PendingVoiceDraft }
  | { ok: false; error: VoiceErrorInfo };

/**
 * Voice service boundary.
 * In production, `submitAudio` uploads the recorded Blob to the backend speech/NLU endpoint.
 * In demo mode, it simulates realistic backend processing and responses.
 */
export const voiceService = {
  async submitAudio(
    _audioBlob: Blob | null,
    scenario: DemoVoiceScenarioId = 'credit_ramesh',
  ): Promise<VoiceSubmitResult> {
    // Simulate realistic speech-to-ledger latency
    await delay(850);

    const customers = getCustomersSnapshot();
    const rameshKumar = customers.find((c) => c.id === 'cust_ramesh_kumar')!;
    const rameshTailor = customers.find((c) => c.id === 'cust_ramesh_tailor')!;
    const suresh = customers.find((c) => c.id === 'cust_suresh')!;
    const priya = customers.find((c) => c.id === 'cust_priya')!;

    switch (scenario) {
      case 'credit_ramesh':
        return {
          ok: true,
          draft: {
            draftId: `draft_${Date.now()}`,
            intent: 'credit',
            transcript: 'Ramesh ke khate mein 2 kilo aata aur ek namak likh do.',
            customerId: rameshKumar.id,
            customerName: rameshKumar.name,
            customerTag: rameshKumar.tag,
            currentOutstanding: rameshKumar.outstanding,
            amount: 105,
            items: [
              { name: 'Aata', quantity: '2 kg', amount: 80 },
              { name: 'Namak', quantity: '1 packet', amount: 25 },
            ],
            confirmationPrompt: 'Ramesh, 2 kilo aata aur ek namak. Total 105 rupaye. Save karun?',
          },
        };

      case 'payment_suresh':
        return {
          ok: true,
          draft: {
            draftId: `draft_${Date.now()}`,
            intent: 'payment',
            transcript: 'Suresh ne 200 rupaye jama kar diye.',
            customerId: suresh.id,
            customerName: suresh.name,
            customerTag: suresh.tag,
            currentOutstanding: suresh.outstanding,
            amount: 200,
            confirmationPrompt: 'Suresh ke khate mein 200 rupaye jama karein?',
          },
        };

      case 'inquiry_priya':
        return {
          ok: true,
          draft: {
            draftId: `draft_${Date.now()}`,
            intent: 'balance_inquiry',
            transcript: 'Priya ke kitne paise baaki hain?',
            customerId: priya.id,
            customerName: priya.name,
            customerTag: priya.tag,
            currentOutstanding: priya.outstanding,
            amount: priya.outstanding,
            confirmationPrompt: `Priya ka kul udhaar ₹${priya.outstanding.toLocaleString('en-IN')} baaki hai.`,
          },
        };

      case 'ambiguous_ramesh':
        return {
          ok: false,
          error: {
            code: 'AMBIGUOUS_CUSTOMER',
            message: 'Kaunse Ramesh ki baat kar rahe hain?',
            transcript: 'Ramesh ke khate mein 150 rupaye likh do.',
            candidates: [rameshKumar, rameshTailor],
            partialDraft: {
              draftId: `draft_${Date.now()}`,
              intent: 'credit',
              transcript: 'Ramesh ke khate mein 150 rupaye likh do.',
              customerId: '',
              customerName: 'Ramesh',
              currentOutstanding: 0,
              suggestedAmount: 150,
              items: [{ name: 'Kirana items', quantity: '1 entry', amount: 150 }],
              confirmationPrompt: '150 rupaye save karun?',
            },
          },
        };

      case 'unclear_speech':
        return {
          ok: false,
          error: {
            code: 'UNCLEAR_SPEECH',
            message: 'Awaaz samajh nahi aayi. Ek baar phir boliye.',
          },
        };

      case 'confirm_amount':
        return {
          ok: false,
          error: {
            code: 'CONFIRM_AMOUNT',
            message: 'Amount confirm kar dijiye.',
            transcript: 'Suresh ke khate mein chawal aur tel likh do.',
            partialDraft: {
              draftId: `draft_${Date.now()}`,
              intent: 'credit',
              transcript: 'Suresh ke khate mein chawal aur tel likh do.',
              customerId: suresh.id,
              customerName: suresh.name,
              customerTag: suresh.tag,
              currentOutstanding: suresh.outstanding,
              suggestedAmount: 220,
              items: [
                { name: 'Chawal', quantity: '2 kg', amount: 120 },
                { name: 'Tel', quantity: '1 pouch', amount: 100 },
              ],
              confirmationPrompt: 'Suresh ke khate mein entry save karun?',
            },
          },
        };
    }
  },

  resolveAmbiguousCustomer(errorInfo: VoiceErrorInfo, customerId: string): PendingVoiceDraft {
    const customer = errorInfo.candidates?.find((c) => c.id === customerId);
    if (!customer) {
      throw new Error('Selected customer not found');
    }
    const amount = errorInfo.partialDraft?.suggestedAmount ?? 150;
    return {
      draftId: errorInfo.partialDraft?.draftId ?? `draft_${Date.now()}`,
      intent: 'credit',
      transcript: errorInfo.transcript ?? '',
      customerId: customer.id,
      customerName: customer.name,
      customerTag: customer.tag,
      currentOutstanding: customer.outstanding,
      amount,
      items: errorInfo.partialDraft?.items,
      confirmationPrompt: `${customer.name}, ₹${amount.toLocaleString('en-IN')}. Save karun?`,
    };
  },

  resolveConfirmAmount(errorInfo: VoiceErrorInfo, amount: number): PendingVoiceDraft {
    const partial = errorInfo.partialDraft;
    if (!partial) {
      throw new Error('Missing partial draft');
    }
    return {
      draftId: partial.draftId,
      intent: partial.intent,
      transcript: partial.transcript,
      customerId: partial.customerId,
      customerName: partial.customerName,
      customerTag: partial.customerTag,
      currentOutstanding: partial.currentOutstanding,
      amount,
      items: partial.items,
      confirmationPrompt: `${partial.customerName}, total ₹${amount.toLocaleString('en-IN')}. Save karun?`,
    };
  },

  async confirmTransaction(draft: PendingVoiceDraft): Promise<VoiceSuccessInfo> {
    if (draft.intent === 'payment') {
      const { transaction, customer } = await ledgerService.recordPayment({
        customerId: draft.customerId,
        amount: draft.amount,
        note: 'Voice payment entry',
        source: 'voice',
      });
      return {
        transactionId: transaction.id,
        customerId: customer.id,
        customerName: customer.name,
        type: 'payment',
        amount: draft.amount,
        updatedBalance: customer.outstanding,
        message: 'Entry save ho gayi!',
      };
    }

    const { transaction, customer } = await ledgerService.addCreditTransaction({
      customerId: draft.customerId,
      amount: draft.amount,
      items: draft.items,
      source: 'voice',
    });

    return {
      transactionId: transaction.id,
      customerId: customer.id,
      customerName: customer.name,
      type: 'credit',
      amount: draft.amount,
      updatedBalance: customer.outstanding,
      message: 'Entry save ho gayi!',
    };
  },

  async cancelTransaction(_draftId: string): Promise<{ cancelled: boolean }> {
    await delay(100);
    return { cancelled: true };
  },
};
