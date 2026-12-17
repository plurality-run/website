export const site = {
  name: 'Plurality',
  legalName: 'Plurality LLC',
  url: 'https://plurality.run',
  title: 'Plurality | Connect your agents. Keep the history.',
  description:
    'Open infrastructure and practical services for a web of people, agents, and applications. Plurality is in early development, starting with the Synchronic Web.',
  links: {
    github: 'https://github.com/plurality-run',
    syncWeb: 'https://github.com/plurality-run/sync-web',
    x: 'https://x.com/plurality_run',
  },
  social: { xHandle: '@plurality_run', image: '/brand/social-card.png' },
  navigation: [
    { label: 'Why a new web?', href: '/#direction' },
    { label: 'Open foundations', href: '/#foundations' },
  ],
} as const;

// The main branch is production. Preview builds must not advertise themselves to search engines.
const buildBranch = process.env.WORKERS_CI_BRANCH || process.env.CF_PAGES_BRANCH;
export const isPreview = buildBranch
  ? buildBranch !== 'main'
  : Boolean(process.env.WORKERS_CI);

export const demoRequestsEnabled = buildBranch === 'main' && process.env.DEMO_REQUESTS_ENABLED === '1';
export const showDemoPage = demoRequestsEnabled || (isPreview && buildBranch === 'celie/demo-request-preview');
