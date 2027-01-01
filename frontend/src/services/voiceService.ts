import {
  Customer,
  DemoVoiceScenarioId,
  LineItem,
  PendingVoiceDraft,
  VoiceErrorInfo,
  VoiceSuccessInfo,
} from '../types';
import { getCustomersSnapshot, ledgerService } from './ledgerService';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type VoiceSubmitResult =
  | { ok: true; draft: PendingVoiceDraft }
  | { ok: false; error: VoiceErrorInfo };

const DEVANAGARI_MAP: Record<string, string> = {
  // Vowels
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ऋ: 'ri',
  ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au',
  // Matras
  'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', 'ः': 'h',
  '्': '', '़': '',
  // Consonants
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n',
  च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h',
  // Conjuncts & nukta
  क्ष: 'ksh', त्र: 'tr', ज्ञ: 'gy', श्र: 'shr',
  ड़: 'r', ढ़: 'rh', फ़: 'f', ज़: 'z',
  // Digits
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const CONSONANTS = new Set(
  'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहड़ढ़फ़ज़'.split(''),
);
const MATRAS_OR_VIRAMA = new Set('ािीुूृेैोौ्'.split(''));

/**
 * Lightweight Devanagari -> Latin transliterator so Hindi speech transcripts
 * (e.g. "रमेश", "श्रेणी", "आटा", "नमक", "जमा") match Latin customer names & keywords.
 */
function devanagariToLatin(input: string): string {
  let out = '';
  const chars = Array.from(input);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (ch === 'श' && next === '्' && chars[i + 2] === 'र') {
      out += 'shr';
      i += 2;
      if (!MATRAS_OR_VIRAMA.has(chars[i + 1] ?? '') && chars[i + 1] && chars[i + 1] !== ' ') {
        out += 'a';
      }
      continue;
    }

    const mapped = DEVANAGARI_MAP[ch];
    if (mapped !== undefined) {
      out += mapped;
      if (
        CONSONANTS.has(ch) &&
        next &&
        !MATRAS_OR_VIRAMA.has(next) &&
        next !== ' ' &&
        !/[.,!?₹0-9]/.test(next)
      ) {
        out += 'a';
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function capitalizeName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function extractSpokenCustomerName(latinLower: string): string | null {
  const stopWords = new Set([
    'aaj', 'kal', 'abhi', 'ek', 'do', 'teen', 'char', 'paanch',
    'rupaye', 'rs', 'aata', 'atta', 'namak', 'chawal', 'tel', 'cheeni',
  ]);
  const match = latinLower.match(
    /^([a-z]{2,}(?:\s+[a-z]{2,})?)\s+(?:ko|ke|ki|ka|ne|se)\b/i,
  );
  if (match && match[1]) {
    const candidate = match[1].trim();
    if (!stopWords.has(candidate)) {
      return capitalizeName(candidate);
    }
  }
  return null;
}

/**
 * Local rule-based transcript parser for live browser speech-to-text dictation.
 * Supports Hindi (Devanagari), Hinglish, and English.
 */
function parseLocalTranscript(rawTranscript: string): VoiceSubmitResult {
  const transcript = rawTranscript.trim();
  if (!transcript) {
    return {
      ok: false,
      error: {
        code: 'UNCLEAR_SPEECH',
        message: 'Awaaz samajh nahi aayi. Ek baar phir boliye.',
      },
    };
  }

  const latin = devanagariToLatin(transcript);
  const lower = `${transcript.toLowerCase()} ${latin.toLowerCase()}`;
  const latinLower = latin.toLowerCase();
  const customers = getCustomersSnapshot();

  // Match customers by full name first, then partial first-name tokens
  const exactMatches = customers.filter((c) =>
    lower.includes(c.name.toLowerCase()),
  );
  let matchedCustomers: Customer[] = exactMatches;

  if (matchedCustomers.length === 0) {
    matchedCustomers = customers.filter((c) => {
      const firstToken = c.name.split(/\s+/)[0]?.toLowerCase() ?? '';
      return firstToken.length >= 3 && lower.includes(firstToken);
    });
  }

  // Extract items if mentioned (English, Hinglish, or Devanagari-transliterated)
  const items: LineItem[] = [];
  if (lower.includes('aata') || lower.includes('atta') || transcript.includes('आटा')) {
    const qMatch = latinLower.match(/(\d+)\s*(?:kilo|keji|kg)\s*(?:aata|atta)/i);
    const kg = qMatch ? Number(qMatch[1]) : 2;
    items.push({ name: 'Aata', quantity: `${kg} kg`, amount: kg * 40 });
  }
  if (lower.includes('namak') || transcript.includes('नमक')) {
    items.push({ name: 'Namak', quantity: '1 packet', amount: 25 });
  }
  if (lower.includes('chawal') || lower.includes('rice') || transcript.includes('चावल')) {
    const qMatch = latinLower.match(/(\d+)\s*(?:kilo|keji|kg)\s*(?:chawal|rice)/i);
    const kg = qMatch ? Number(qMatch[1]) : 2;
    items.push({ name: 'Chawal', quantity: `${kg} kg`, amount: kg * 60 });
  }
  if (lower.includes('tel') || lower.includes('oil') || transcript.includes('तेल')) {
    items.push({ name: 'Tel', quantity: '1 pouch', amount: 100 });
  }
  if (lower.includes('cheeni') || lower.includes('chini') || lower.includes('sugar') || transcript.includes('चीनी')) {
    items.push({ name: 'Cheeni', quantity: '1 kg', amount: 60 });
  }

  // Extract numeric amount (rupees) — prioritize explicit ₹/rupaye, else last standalone number
  const currencyMatch = latin.match(/(?:₹|rs\.?\s*)(\d+(?:,\d+)*)/i) ||
    latin.match(/(\d+(?:,\d+)*)\s*(?:rupaye|rupaiye|rupees|rs|inr)/i);
  let parsedAmount = currencyMatch ? Number(currencyMatch[1].replace(/,/g, '')) : 0;
  if (!parsedAmount) {
    const allNums = Array.from(latin.matchAll(/\b(\d+(?:,\d+)*)\b/g));
    if (allNums.length > 0 && items.length === 0) {
      parsedAmount = Number(allNums[allNums.length - 1][1].replace(/,/g, ''));
    }
  }
  if (!parsedAmount && items.length > 0) {
    parsedAmount = items.reduce((sum, i) => sum + i.amount, 0);
  }

  const isPayment =
    lower.includes('jama') ||
    lower.includes('diye') ||
    lower.includes('diya') ||
    lower.includes('paid') ||
    lower.includes('payment') ||
    lower.includes('vasool');

  const isInquiry =
    lower.includes('kitne') ||
    lower.includes('kitna') ||
    lower.includes('hisaab') ||
    lower.includes('balance') ||
    lower.includes('baaki hai') ||
    lower.includes('baki hai');

  if (matchedCustomers.length > 1) {
    return {
      ok: false,
      error: {
        code: 'AMBIGUOUS_CUSTOMER',
        message: `Kaunse ${matchedCustomers[0].name.split(' ')[0]} ki baat kar rahe hain?`,
        transcript,
        candidates: matchedCustomers,
        partialDraft: {
          draftId: `draft_${crypto.randomUUID()}`,
          intent: isPayment ? 'payment' : 'credit',
          transcript,
          customerId: '',
          customerName: matchedCustomers[0].name.split(' ')[0],
          currentOutstanding: 0,
          suggestedAmount: parsedAmount > 0 ? parsedAmount : 150,
          items: items.length > 0 ? items : undefined,
          confirmationPrompt: 'Save karun?',
        },
      },
    };
  }

  // Support new spoken customer names not yet in demo list
  let customer = matchedCustomers[0];
  if (!customer) {
    const spokenName = extractSpokenCustomerName(latinLower);
    if (!spokenName) {
      return {
        ok: false,
        error: {
          code: 'UNCLEAR_SPEECH',
          message: 'Customer ka naam samajh nahi aaya. Ek baar phir boliye.',
          transcript,
        },
      };
    }
    customer = {
      id: `__new__:${spokenName}`,
      name: spokenName,
      tag: 'New Customer',
      phone: '+91 98000 00000',
      outstanding: 0,
      lastActivity: 'New entry',
      lastActivityAt: new Date().toISOString(),
    };
  }

  if (isInquiry && !isPayment) {
    return {
      ok: true,
      draft: {
        draftId: `draft_${crypto.randomUUID()}`,
        intent: 'balance_inquiry',
        transcript,
        customerId: customer.id,
        customerName: customer.name,
        customerTag: customer.tag,
        currentOutstanding: customer.outstanding,
        amount: customer.outstanding,
        confirmationPrompt: `${customer.name} ka kul udhaar ₹${customer.outstanding.toLocaleString('en-IN')} baaki hai.`,
      },
    };
  }

  if (!parsedAmount || parsedAmount <= 0) {
    return {
      ok: false,
      error: {
        code: 'CONFIRM_AMOUNT',
        message: 'Amount confirm kar dijiye.',
        transcript,
        partialDraft: {
          draftId: `draft_${crypto.randomUUID()}`,
          intent: isPayment ? 'payment' : 'credit',
          transcript,
          customerId: customer.id,
          customerName: customer.name,
          customerTag: customer.tag,
          currentOutstanding: customer.outstanding,
          suggestedAmount: 100,
          items: items.length > 0 ? items : undefined,
          confirmationPrompt: `${customer.name} ke khate mein entry save karun?`,
        },
      },
    };
  }

  return {
    ok: true,
    draft: {
      draftId: `draft_${crypto.randomUUID()}`,
      intent: isPayment ? 'payment' : 'credit',
      transcript,
      customerId: customer.id,
      customerName: customer.name,
      customerTag: customer.tag,
      currentOutstanding: customer.outstanding,
      amount: parsedAmount,
      items: !isPayment && items.length > 0 ? items : undefined,
      confirmationPrompt: isPayment
        ? `${customer.name} ke khate mein ₹${parsedAmount.toLocaleString('en-IN')} jama karein?`
        : `${customer.name}, total ₹${parsedAmount.toLocaleString('en-IN')}. Save karun?`,
    },
  };
}

/**
 * Voice service boundary.
 * Uses local Web Speech API transcript -> backend NLU (if reachable) or local NLU parser,
 * and falls back to demo scenarios when no spoken transcript is captured.
 */
export const voiceService = {
  async submitAudio(
    audioBlob: Blob | null,
    scenario: DemoVoiceScenarioId = 'credit_ramesh',
    spokenTranscript?: string,
  ): Promise<VoiceSubmitResult> {
    const cleanTranscript = spokenTranscript?.trim() ?? '';

    if (cleanTranscript.length > 0) {
      // Try backend NLU if available, otherwise parse locally
      const apiBase = import.meta.env.VITE_API_BASE_URL || '';
      if (apiBase || window.location.port === '8080' || window.location.port === '3000') {
        try {
          const formData = new FormData();
          formData.append('transcript', cleanTranscript);
          if (audioBlob) {
            formData.append('audio', audioBlob, 'dictation.webm');
          }
          const resp = await fetch(`${apiBase}/api/voice/process`, {
            method: 'POST',
            body: formData,
          });
          if (resp.ok) {
            const json = (await resp.json()) as VoiceSubmitResult;
            if (json && typeof json.ok === 'boolean') {
              return json;
            }
          }
        } catch {
          // Backend offline: fall through to local transcript parser
        }
      }

      await delay(320);
      return parseLocalTranscript(cleanTranscript);
    }

    // No live transcript captured -> run selected demo scenario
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
            draftId: `draft_${crypto.randomUUID()}`,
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
            draftId: `draft_${crypto.randomUUID()}`,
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
            draftId: `draft_${crypto.randomUUID()}`,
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
              draftId: `draft_${crypto.randomUUID()}`,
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
              draftId: `draft_${crypto.randomUUID()}`,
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
      draftId: errorInfo.partialDraft?.draftId ?? `draft_${crypto.randomUUID()}`,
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
    let targetCustomerId = draft.customerId;
    if (targetCustomerId.startsWith('__new__:')) {
      const created = await ledgerService.addCustomer({
        name: draft.customerName,
        confirmationId: draft.draftId,
        phone: '+91 98000 00000',
      });
      targetCustomerId = created.id;
    }

    if (draft.intent === 'payment') {
      const { transaction, customer } = await ledgerService.recordPayment({
        confirmationId: draft.draftId,
        customerId: targetCustomerId,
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
      confirmationId: draft.draftId,
      customerId: targetCustomerId,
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
