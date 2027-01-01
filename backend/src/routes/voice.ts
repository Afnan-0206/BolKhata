import { Router } from 'express';
import multer from 'multer';
import { LedgerError } from '../services/ledgerService.js';
import { voiceNluService } from '../services/voiceNluService.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max audio chunk
});

// POST /api/voice/process - Audio file or transcript to NLU intent draft
router.post('/process', upload.single('audio'), async (req, res) => {
  try {
    const transcript = (req.body.transcript as string) || '';
    const scenario = (req.body.scenario as string) || undefined;
    const audioMimeType = req.file?.mimetype;

    // In demo / hackathon mode, if transcript is empty but scenario is provided,
    // map scenario to sample voice phrase
    let effectiveTranscript = transcript;
    if (!effectiveTranscript && scenario) {
      switch (scenario) {
        case 'credit_ramesh':
          effectiveTranscript = 'Ramesh ke khate mein 2 kilo aata aur ek namak likh do.';
          break;
        case 'payment_suresh':
          effectiveTranscript = 'Suresh ne 200 rupaye jama kar diye.';
          break;
        case 'inquiry_priya':
          effectiveTranscript = 'Priya ke kitne paise baaki hain?';
          break;
        case 'ambiguous_ramesh':
          effectiveTranscript = 'Ramesh ke khate mein 150 rupaye likh do.';
          break;
        case 'confirm_amount':
          effectiveTranscript = 'Suresh ke khate mein chawal aur tel likh do.';
          break;
        case 'unclear_speech':
          effectiveTranscript = '';
          break;
      }
    }

    const result = await voiceNluService.processVoiceInput({
      transcript: effectiveTranscript,
      scenario,
      audioMimeType,
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      error: {
        code: 'GENERIC',
        message: error.message || 'Awaaz samajh nahi aayi. Ek baar phir boliye.',
      },
    });
  }
});

// POST /api/voice/confirm - Confirmation step of two-phase commit
router.post('/confirm', (req, res) => {
  try {
    const { draftId, draft } = req.body;
    if (!draftId && !draft) {
      res.status(400).json({ ok: false, error: 'draftId or draft payload required' });
      return;
    }

    const successInfo = voiceNluService.confirmDraft({ draftId, draft });
    res.json({ ok: true, data: successInfo });
  } catch (error: any) {
    res.status(error instanceof LedgerError ? error.status : 400).json({ ok: false, error: error.message });
  }
});

// POST /api/voice/cancel - Cancel pending voice draft
router.post('/cancel', (req, res) => {
  try {
    const { draftId } = req.body;
    if (!draftId) {
      res.status(400).json({ ok: false, error: 'draftId is required' });
      return;
    }

    const result = voiceNluService.cancelDraft(draftId);
    res.json({ ok: true, data: result });
  } catch (error: any) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

export default router;
