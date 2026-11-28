import type { Agreement, ClarifyQuestion, MissingField, ParsedDetails } from './types';
import { normalizeDate } from './format';

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80,
  ninety: 90, hundred: 100, thousand: 1000, lakh: 100000, lac: 100000, crore: 10000000,
};

function wordsToNumber(text: string): number | null {
  const parts = text.toLowerCase().split(/\s+/).filter(Boolean);
  let total = 0;
  let current = 0;
  let matched = false;
  for (const p of parts) {
    if (p in NUMBER_WORDS) {
      matched = true;
      const v = NUMBER_WORDS[p];
      if (v === 100) current = (current || 1) * 100;
      else if (v >= 1000) { total += (current || 1) * v; current = 0; }
      else current += v;
    } else if (/^\d+$/.test(p)) {
      matched = true;
      current = Number(p);
    } else if (current > 0 || total > 0) {
      break;
    }
  }
  return matched ? total + current : null;
}

function parseAmount(raw: string): string {
  const cleaned = raw.replace(/,/g, '');
  const digitMatch = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (digitMatch) {
    let num = Number(digitMatch[1]);
    const mult = cleaned.toLowerCase().match(/(thousand|lakh|lac|crore|hundred)/);
    if (mult) {
      if (mult[1] === 'thousand') num = Number(digitMatch[1]) * 1000;
      else if (mult[1] === 'lakh' || mult[1] === 'lac') num = Number(digitMatch[1]) * 100000;
      else if (mult[1] === 'crore') num = Number(digitMatch[1]) * 10000000;
      else if (mult[1] === 'hundred') num = Number(digitMatch[1]) * 100;
    } else if (num < 1000) {
      const words = wordsToNumber(cleaned.replace(/[^a-z0-9\s]/gi, ' '));
      if (words && words !== num) num = words;
    }
    return String(Math.round(num));
  }
  const words = wordsToNumber(cleaned.replace(/[^a-z0-9\s]/gi, ' '));
  return words ? String(words) : '';
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function parseSpokenDate(text: string): string {
  const t = text.toLowerCase().trim();
  let m = t.match(/(\d{1,2})\s*(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]+)\s*,?\s*(\d{4})?/);
  if (m) {
    const mon = MONTHS.findIndex((mo) => mo.startsWith(m![2].slice(0, 3)));
    if (mon >= 0) {
      const year = m[3] ? Number(m[3]) : new Date().getFullYear();
      return `${year}-${String(mon + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    }
  }
  m = t.match(/([a-z]+)\s+(\d{1,2})\s*(?:st|nd|rd|th)?\s*,?\s*(\d{4})?/);
  if (m) {
    const mon = MONTHS.findIndex((mo) => mo.startsWith(m![1].slice(0, 3)));
    if (mon >= 0) {
      const year = m[3] ? Number(m[3]) : new Date().getFullYear();
      return `${year}-${String(mon + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    }
  }
  m = t.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[0];
  m = t.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (m) {
    const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yr}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return '';
}

interface FieldPattern {
  field: keyof ParsedDetails;
  en: RegExp[];
  ta: RegExp[];
}

const PATTERNS: FieldPattern[] = [
  {
    field: 'totalAmount',
    en: [/(?:total(?:\s+(?:payment|amount|cost|price))?|payment|amount|cost|price|rate|charge)\s*(?:is|of|for|:)?\s*(?:rs\.?|rupees|inr|₹)?\s*([\d,]+(?:\.\d+)?\s*(?:thousand|lakh|lac|crore|hundred)?|[a-z\s]+rupees)/i],
    ta: [/(?:மொத்த|கட்டணம்|விலை|தொகை)\s*(?:தொகை)?\s*([\d,]+(?:\.\d+)?)\s*(?:ரூபாய்|ரூ|₹)?/],
  },
  {
    field: 'advance',
    en: [/(?:advance|adv\.?|upfront|down\s*payment|initial\s+payment)\s*(?:payment)?\s*(?:is|of|for|:)?\s*(?:rs\.?|rupees|inr|₹)?\s*([\d,]+(?:\.\d+)?\s*(?:thousand|lakh|crore|hundred)?)/i],
    ta: [/(?:முன்பணம்|அட்வான்ஸ்)\s*([\d,]+(?:\.\d+)?)\s*(?:ரூபாய்|ரூ|₹)?/],
  },
  {
    field: 'remaining',
    en: [/(?:remaining|balance|rest|pending)\s*(?:payment|amount)?\s*(?:is|of|for|:)?\s*(?:rs\.?|rupees|inr|₹)?\s*([\d,]+(?:\.\d+)?)/i],
    ta: [/(?:மீதி|பாக்கி|நிலுவை)\s*(?:தொகை)?\s*([\d,]+(?:\.\d+)?)\s*(?:ரூபாய்|ரூ|₹)?/],
  },
  {
    field: 'deadline',
    en: [/(?:deadline|due\s*(?:date)?|complete(?:d)?\s*(?:by|on)|finish(?:ed)?\s*(?:by|on)|before|by)\s+(?:the\s+)?((?:\d{1,2}\s*(?:st|nd|rd|th)?\s+)?[a-z]+\s*,?\s*\d{4}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2}|[a-z]+\s+\d{1,2})/i],
    ta: [/(?:காலக்கெடு|முடிக்க\s*வேண்டிய|வரை)\s*(?:தேதி)?\s*([\d]{1,2}[\/\-.][\d]{1,2}(?:[\/\-.][\d]{2,4})?)/],
  },
  {
    field: 'startDate',
    en: [/(?:start(?:s|ing)?(?:\s+(?:date|on|from))?|begin(?:s|ning)?\s*(?:on|from)?|from)\s+(?:the\s+)?((?:\d{1,2}\s*(?:st|nd|rd|th)?\s+)?[a-z]+\s*,?\s*\d{4}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2})/i],
    ta: [/(?:தொடக்கம்|ஆரம்பம்)\s*([\d]{1,2}[\/\-.][\d]{1,2}(?:[\/\-.][\d]{2,4})?)/],
  },
  {
    field: 'firstPartyResponsibilities',
    en: [/(?:first\s+party|([a-z]+(?:\s+[a-z]+)?))\s+(?:will|should|has\s+to|needs?\s+to|is\s+responsible\s+for)\s+(provide|bring|arrange|supply|buy|purchase|give)[^.!?]*/i],
    ta: [/(முதல்\s*தரப்பினர்?|ரவி|குமார்)\s*(வழங்க|கொண்டு\s*வர|ஏற்பாடு)[^.]*/],
  },
  {
    field: 'secondPartyResponsibilities',
    en: [/(?:second\s+party|client|customer)\s+(?:will|should|has\s+to|needs?\s+to|is\s+responsible\s+for)\s+[^.!?]*/i],
    ta: [/(இரண்டாம்\s*தரப்பினர்?)\s*[^.]*/],
  },
  {
    field: 'conditions',
    en: [/(?:condition|if\s+(?:the\s+)?(?:work|payment)|note|warranty|guarantee)\s*(?:is|:)?\s*[^.!?]+/i],
    ta: [/(?:நிபந்தனை|குறிப்பு)\s*[^.]*/],
  },
];

function parseNamePair(text: string): { firstParty?: string; secondParty?: string } {
  const enPatterns = [
    /(?:between|agreement\s+between)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:and|&)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/,
    /([A-Z][a-z]+)\s+(?:gives|gave|hires?|employs?|orders?|asks?)\s+([A-Z][a-z]+)(?:\s+(?:for|to|for the work))/,
    /([A-Z][a-z]+)\s+(?:is\s+the\s+)?(?:customer|client|owner)\s*(?:,|and)?\s*([A-Z][a-z]+)\s+(?:is\s+the\s+)?(?:service\s*provider|worker|contractor|vendor)/,
    /([A-Z][a-z]+)\s+(?:is\s+the\s+)?(?:service\s*provider|worker|contractor|vendor)\s*(?:,|and)?\s*([A-Z][a-z]+)\s+(?:is\s+the\s+)?(?:customer|client|owner)/,
  ];
  for (const p of enPatterns) {
    const m = text.match(p);
    if (m && m[1] && m[2]) {
      return { firstParty: titleCase(m[1]), secondParty: titleCase(m[2]) };
    }
  }
  const taPattern = /([\u0B80-\u0BFF]+)\s*(?:மற்றும்|\+|என்பவருக்கும்)\s*([\u0B80-\u0BFF]+)/;
  const tam = text.match(taPattern);
  if (tam) return { firstParty: tam[1], secondParty: tam[2] };
  return {};
}

function titleCase(s: string): string {
  return s.trim().replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

function extractService(text: string): string | undefined {
  const en = text.match(
    /(?:for|about|regarding|work\s*(?:is|of)?|service\s*(?:is|of)?)\s+(?:the\s+)?((?:electrical|plumbing|painting|carpentry|wiring|repair|maintenance|installation|cleaning|tutoring|teaching|construction|renovation|AC|appliance)\s+[^.,;!?]*(?:work|service|repair|installation|wiring|fixing|fitting|classes|tuition)?)/i,
  );
  if (en) return en[1].trim();
  const ta = text.match(/(மின்சார|பிளம்பிங்|வண்ணம்|கட்டுமானம்|கூரை|ஏசி|வேலை|பழுது|பராமரிப்பு)[\u0B80-\u0BFF\s]*வேலை/);
  if (ta) return ta[0].trim();
  const generic = text.match(/(?:for|about)\s+(?:a\s+|an\s+|the\s+)?([a-z][a-z\s]{4,40}?)(?:\s+(?:work|service))?(?:[.,;!?]|$)/i);
  if (generic) return generic[1].trim();
  return undefined;
}

export function parseAgreementText(transcript: string): ParsedDetails {
  const result: ParsedDetails = {};
  const names = parseNamePair(transcript);
  if (names.firstParty) result.firstParty = names.firstParty;
  if (names.secondParty) result.secondParty = names.secondParty;

  for (const { field, en, ta } of PATTERNS) {
    for (const p of en) {
      const m = transcript.match(p);
      if (m && m[1]) {
        const value = field === 'deadline' || field === 'startDate'
          ? normalizeDate(parseSpokenDate(m[0]))
          : field === 'totalAmount' || field === 'advance' || field === 'remaining'
            ? parseAmount(m[1])
            : m[0].trim().replace(/\s+/g, ' ');
        if (value && !result[field]) result[field] = value;
        break;
      }
    }
    if (result[field]) continue;
    for (const p of ta) {
      const m = transcript.match(p);
      if (m) {
        const value = field === 'deadline' || field === 'startDate'
          ? normalizeDate(m[1])
          : field === 'totalAmount' || field === 'advance' || field === 'remaining'
            ? parseAmount(m[1])
            : m[0].trim();
        if (value && !result[field]) result[field] = value;
        break;
      }
    }
  }

  if (!result.service) {
    const svc = extractService(transcript);
    if (svc) result.service = titleCase(svc);
  }

  if (result.totalAmount && result.advance) {
    const rem = Number(result.totalAmount) - Number(result.advance);
    if (!result.remaining && rem > 0) result.remaining = String(rem);
  }

  return result;
}

export function findMissing(a: Agreement): MissingField[] {
  const missing: MissingField[] = [];
  if (!a.firstParty.trim()) missing.push('firstParty');
  if (!a.secondParty.trim()) missing.push('secondParty');
  if (!a.service.trim()) missing.push('service');
  if (!a.totalAmount.trim() || Number(a.totalAmount.replace(/\D/g, '')) <= 0) missing.push('totalAmount');
  if (!a.deadline.trim()) missing.push('deadline');
  return missing;
}

export function buildClarifyQuestions(a: Agreement): ClarifyQuestion[] {
  const missing = findMissing(a);
  const qs: ClarifyQuestion[] = [];
  for (const f of missing) {
    switch (f) {
      case 'firstParty':
        qs.push({ field: f, question: 'Who is the first party — the person who needs the work done?' });
        break;
      case 'secondParty':
        qs.push({ field: f, question: 'Who is the second party — the person providing the service?' });
        break;
      case 'service':
        qs.push({ field: f, question: 'What work or service was agreed?' });
        break;
      case 'totalAmount':
        qs.push({ field: f, question: 'What is the agreed payment for the work?' });
        break;
      case 'deadline':
        qs.push({ field: f, question: 'When should the work be completed?' });
        break;
    }
  }
  return qs;
}
