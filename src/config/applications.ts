export const applications = [
  {
    id: 'code-commons',
    name: 'Code Commons',
    description: 'Publish code and releases from your journal and link to projects maintained elsewhere.',
    example: 'A maintainer publishes a release in their journal. A downstream project links to the exact revision it used, while another journal can retain the release with a reference back to its source.',
  },
  {
    id: 'linked-notes',
    name: 'Linked Notes',
    description: 'Build a knowledge graph that connects your notes, sources, and ideas across journals.',
    example: 'Two researchers publish notes in their own journals. One can link to a specific claim in the other\'s notes and add supporting or conflicting evidence without editing the original.',
  },
  {
    id: 'open-feeds',
    name: 'Open Feeds',
    description: 'Publish posts from your own journal and follow conversations across independent feeds.',
    example: 'You reply to a post from your own journal. An app that understands both journals can show the reply in context without either writer needing an account on the same platform.',
  },
  {
    id: 'forecast-exchange',
    name: 'Forecast Exchange',
    description: 'Publish forecasts and real-time estimates, then compare them as evidence and outcomes come in.',
    example: 'Different forecasters publish estimates for the same question. Each journal keeps its own revisions, so readers can compare earlier estimates with later updates without losing the original forecasts.',
  },
  {
    id: 'open-galleries',
    name: 'Open Galleries',
    description: 'Host your artwork in your own journal and curate collections that link to artists across the web.',
    example: 'An artist publishes a work in their journal. A curator can include a reference to it in a collection on another journal, keeping the work tied to its source.',
  },
] as const;
