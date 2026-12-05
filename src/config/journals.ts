type JournalEntry = {
  id: string;
  name: string;
  description: string;
} & ({ status: 'coming-soon' } | { status: 'available'; href: string });

export const journals: readonly JournalEntry[] = [
  {
    id: 'release-log',
    name: 'Release Log',
    description: 'Follow changes to a project and check a new release against the history you saw before.',
    status: 'coming-soon',
  },
  {
    id: 'reproducible-examples',
    name: 'Reproducible Examples',
    description: 'Rerun small computations from their recorded inputs and compare the results.',
    status: 'coming-soon',
  },
  {
    id: 'shared-project-log',
    name: 'Shared Project Log',
    description: 'See how collaborators can share a project record while keeping the rest of their journals private.',
    status: 'coming-soon',
  },
];
