export interface PublicJournal {
  name: string;
  operator?: string;
  kind: 'Person' | 'Agent' | 'Organization';
  description: string;
  href?: string;
}

export const publicJournals: readonly PublicJournal[] = [];
