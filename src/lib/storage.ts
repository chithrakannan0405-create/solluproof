import type { Agreement, AgreementStatus } from './types';
import { makeReferenceId } from './format';
import { emptyAgreement } from './types';

const STORAGE_KEY = 'solluproof_agreements_v1';

function sampleAgreement(): Agreement {
  const a = emptyAgreement(
    'This agreement is between Ravi and Kumar for electrical repair work. The total payment is 2000 rupees, with an advance of 500 rupees and the remaining 1500 rupees to be paid after the work is done. The work must be completed by 30 November 2026. Ravi will provide the materials, and Kumar will bring his own tools and complete the wiring safely.',
    'en',
    'sample',
  );
  a.firstParty = 'Ravi';
  a.secondParty = 'Kumar';
  a.service = 'Electrical repair work';
  a.totalAmount = '2000';
  a.advance = '500';
  a.remaining = '1500';
  a.startDate = '2026-11-20';
  a.deadline = '2026-11-30';
  a.firstPartyResponsibilities = 'Ravi will provide all required materials and keep the work area accessible.';
  a.secondPartyResponsibilities = 'Kumar will bring his own tools and complete the electrical wiring safely and correctly.';
  a.conditions = 'The remaining payment of ₹1,500 is due only after the work is completed and checked by Ravi.';
  a.referenceId = makeReferenceId(a.id);
  a.status = 'draft';
  return a;
}

export function loadAgreements(): Agreement[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as Agreement[];
      return [];
    }
  } catch {
    // corrupted storage falls through to seed
  }
  const seeded = [sampleAgreement()];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // storage unavailable; session-only
  }
  return seeded;
}

export function saveAgreements(list: Agreement[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // storage unavailable; keep in memory only
  }
}

export function activityEntries(agreements: Agreement[]) {
  const entries = agreements.flatMap((a) => {
    const items: { label: string; at: string; status: Agreement['status']; ref: string }[] = [
      { label: `Agreement ${a.referenceId || '(new)'} created from ${a.source === 'sample' ? 'sample' : a.source === 'voice' ? 'voice input' : a.source === 'text' ? 'typed text' : 'manual entry'}`, at: a.createdAt, status: a.status, ref: a.referenceId },
    ];
    if (a.firstPartyConfirmed) {
      items.push({ label: `First party (${a.firstParty || 'First Party'}) confirmed — DEMO ONLY`, at: a.updatedAt, status: a.status, ref: a.referenceId });
    }
    if (a.secondPartyConfirmed) {
      items.push({ label: `Second party (${a.secondParty || 'Second Party'}) confirmed — DEMO ONLY`, at: a.updatedAt, status: a.status, ref: a.referenceId });
    }
    return items;
  });
  return entries.sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime()).slice(0, 8);
}
