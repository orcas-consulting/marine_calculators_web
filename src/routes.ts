export const pageTitles = {
  home: 'Marine Calculators',
  resources: 'Resources',
  'linear-wave': 'Linear Wave Theory',
  'extreme-waves': 'Extreme Individual Waves',
  'battjes-groenendijk': 'Shallow-Water Wave Heights',
  'shoaling-refraction': 'Wave Shoaling and Refraction',
  'stokes-drift': 'Stokes Drift',
  'wind-holthuijsen': 'Wind Waves - Holthuijsen',
  'wind-carter': 'Wind Waves - Carter',
  'cyclone-waves': 'Cyclone Waves',
  'fall-velocity': 'Fall Velocity',
  'bed-shear': 'Bed Shear Stress',
  'critical-current': 'Critical Current Speed',
  'critical-shear': 'Critical Bed Shear Stress',
  'critical-orbital': 'Critical Bed Orbital Velocity',
  'beach-slope': 'Beach-Face Slope',
  'sediment-density': 'Sediment Density and Porosity',
  'wave-setup': 'Wave Run-up and Setup on Beaches',
  'fringe-setup': 'Wind and Wave Setup on a Fringing Reef',
  'wind-setup': 'Wind Setup in an Enclosed Water Body',
  'rock-sizing': 'Rock Sizing for Sea Dikes and Revetments',
  'eurotop-smooth': 'EurOtop Dikes and Embankment Seawalls',
  'eurotop-rubble': 'EurOtop Armoured Rubble Slopes and Mounds',
  'eurotop-vertical': 'EurOtop Plain Vertical and Steep Walls',
  'submerged-breakwater': 'Wave Transmission over Submerged Breakwater',
  'reef-balls': 'Wave Transmission over Reef Balls',
  'vertical-wall-scour': 'Local Scour at a Vertical Wall Toe',
  'toe-armour': 'Toe Armour Stability',
  'armour-layers': 'Armour, Underlayer and Filters',
  'depth-breaking': 'Depth-Limited Breaking and Beach State',
  'rubble-reflection': 'Rubble-Mound Reflection Screening',
  'longshore-transport': 'CERC Longshore Sediment Transport',
  'pile-loading': 'Regular-Wave Loading on a Slender Pile',
  'pipeline-stability': 'Subsea Pipeline Stability Screening',
  'settling-time': 'Settling Time Through a Water Depth',
  'eurotop-composite': 'EurOtop Composite Vertical Walls',
  'theory-selection': 'Nonlinear Regular Wave Theory',
} as const

export type PageId = keyof typeof pageTitles
export const previewPages: readonly PageId[] = [
  'vertical-wall-scour', 'toe-armour', 'armour-layers', 'depth-breaking',
  'rubble-reflection', 'longshore-transport', 'pile-loading',
  'pipeline-stability', 'settling-time', 'eurotop-composite', 'theory-selection',
]

export function isPreviewPage(id: PageId): boolean {
  return previewPages.includes(id)
}

export function isPageId(id: string): id is PageId {
  return Object.prototype.hasOwnProperty.call(pageTitles, id)
}

export function pagePath(id: PageId, base: string): string {
  return id === 'home' ? base : `${base}${id}/`
}

export function pageDescription(id: PageId): string {
  if (id === 'home') return 'Browser-based coastal and marine engineering calculators with equations, graphs and applicability guidance.'
  if (id === 'resources') return 'References and resources for coastal and marine engineering calculations.'
  return `${pageTitles[id]}: a coastal and marine engineering calculator with equations and applicability guidance.`
}
