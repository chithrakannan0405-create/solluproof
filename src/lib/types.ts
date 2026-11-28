export type AgreementStatus = 'draft' | 'awaiting_first' | 'awaiting_second' | 'confirmed' | 'rejected';

export interface Agreement {
  id: string;
  referenceId: string;
  transcript: string;
  language: 'en' | 'ta';
  createdAt: string;
  updatedAt: string;
  status: AgreementStatus;
  firstParty: string;
  secondParty: string;
  service: string;
  totalAmount: string;
  advance: string;
  remaining: string;
  startDate: string;
  deadline: string;
  firstPartyResponsibilities: string;
  secondPartyResponsibilities: string;
  conditions: string;
  firstPartyConfirmed: boolean;
  secondPartyConfirmed: boolean;
  source: 'voice' | 'text' | 'manual' | 'sample';
}

export const emptyAgreement = (transcript = '', language: 'en' | 'ta' = 'en', source: Agreement['source'] = 'text'): Agreement => ({
  id: crypto.randomUUID(),
  referenceId: '',
  transcript,
  language,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  status: 'draft',
  firstParty: '',
  secondParty: '',
  service: '',
  totalAmount: '',
  advance: '',
  remaining: '',
  startDate: '',
  deadline: '',
  firstPartyResponsibilities: '',
  secondPartyResponsibilities: '',
  conditions: '',
  firstPartyConfirmed: false,
  secondPartyConfirmed: false,
  source,
});

export interface ParsedDetails {
  firstParty?: string;
  secondParty?: string;
  service?: string;
  totalAmount?: string;
  advance?: string;
  remaining?: string;
  startDate?: string;
  deadline?: string;
  firstPartyResponsibilities?: string;
  secondPartyResponsibilities?: string;
  conditions?: string;
}

export type MissingField = 'firstParty' | 'secondParty' | 'service' | 'totalAmount' | 'deadline';

export interface ClarifyQuestion {
  field: MissingField;
  question: string;
  options?: string[];
}
