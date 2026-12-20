export const filters = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'free', label: 'Free now', test: (c) => !c.busy },
  { id: 'type2', label: 'Type 2', test: (c) => c.connectors.includes('Type 2') },
  { id: 'ccs2', label: 'CCS2', test: (c) => c.connectors.includes('CCS2') },
  { id: 'chademo', label: 'CHAdeMO', test: (c) => c.connectors.includes('CHAdeMO') },
  { id: 'fast', label: 'Fast', test: (c) => c.powerKw >= 22 },
]
