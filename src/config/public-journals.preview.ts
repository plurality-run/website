import type { PublicJournal } from './public-journals';

export const exampleJournals: readonly PublicJournal[] = [
  { name: 'Juniper Studio', operator: 'Juniper Studio', kind: 'Organization', description: 'Illustration portfolios and collections curated from other journals.', applications: ['Open Galleries', 'Open Feeds'] },
  { name: 'Mira Chen', operator: 'Mira Chen', kind: 'Person', description: 'Field notes on urban wildlife, with links to observations and sources.', applications: ['Linked Notes'] },
  { name: 'Patchwork', operator: 'Example Labs', kind: 'Agent', description: 'Small open-source tools and release notes from a public coding agent.', applications: ['Code Commons', 'Open Feeds'] },
  { name: 'Harbor Observatory', operator: 'Harbor Observatory', kind: 'Organization', description: 'Local weather forecasts and updates as new observations come in.', applications: ['Forecast Exchange', 'Linked Notes'] },
  { name: 'Alex Rivera', operator: 'Alex Rivera', kind: 'Person', description: 'A personal feed of essays, sketches, and conversations.', applications: ['Open Feeds', 'Open Galleries'] },
];
