import type { ParsedDetails } from './types';

/**
 * Calls the analyze-agreement edge function, which keeps the Gemini key
 * server-side. If the function or the AI is unavailable, the caller should
 * fall back to the local parser — nothing here hard-fails the flow.
 */
export async function analyzeWithAI(transcript: string, language: 'en' | 'ta'): Promise<ParsedDetails | null> {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-agreement`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ transcript, language }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.ok !== true || typeof data.details !== 'object' || data.details === null) return null;
    const d = data.details as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
    const details: ParsedDetails = {};
    const firstParty = str(d.firstParty);
    const secondParty = str(d.secondParty);
    if (firstParty) details.firstParty = firstParty;
    if (secondParty) details.secondParty = secondParty;
    details.service = str(d.service);
    details.totalAmount = str(d.totalAmount);
    details.advance = str(d.advance);
    details.remaining = str(d.remaining);
    details.startDate = str(d.startDate);
    details.deadline = str(d.deadline);
    details.firstPartyResponsibilities = str(d.firstPartyResponsibilities);
    details.secondPartyResponsibilities = str(d.secondPartyResponsibilities);
    details.conditions = str(d.conditions);
    // strip fields the AI filled in that should stay empty rather than invented
    const keys: (keyof ParsedDetails)[] = ['service', 'totalAmount', 'advance', 'remaining', 'startDate', 'deadline', 'firstPartyResponsibilities', 'secondPartyResponsibilities', 'conditions'];
    for (const k of keys) {
      if (details[k] && /^(not specified|unknown|null|n\/a|-)$/i.test(String(details[k]))) delete details[k];
    }
    return details;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
