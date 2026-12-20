import { ComponentType, Product } from '../types';

export const COMPONENT_STEP_ORDER: ComponentType[] = [
  'cpu',
  'motherboard',
  'ram',
  'gpu',
  'storage',
  'psu',
  'case',
  'cooler',
];

export interface StepMeta {
  type: ComponentType;
  label: string;
  shortLabel: string;
  description: string;
  required: boolean;
}

export const COMPONENT_STEPS: StepMeta[] = [
  {
    type: 'cpu',
    label: 'Processeur (CPU)',
    shortLabel: 'Processeur',
    description: 'Le moteur de calcul qui définit le socket de la carte mère (AM5 ou LGA1700).',
    required: true,
  },
  {
    type: 'motherboard',
    label: 'Carte mère',
    shortLabel: 'Carte mère',
    description: 'Doit correspondre au socket du processeur et au format du boîtier (ATX / mATX).',
    required: true,
  },
  {
    type: 'ram',
    label: 'Mémoire vive (RAM)',
    shortLabel: 'Mémoire RAM',
    description: 'Le standard DDR4 ou DDR5 doit impérativement correspondre à la carte mère.',
    required: true,
  },
  {
    type: 'gpu',
    label: 'Carte graphique (GPU)',
    shortLabel: 'Carte graphique',
    description: 'Essentielle pour le jeu, la 3D, la vidéo 4K et l’IA locale. Vérifie la longueur et la puissance.',
    required: false,
  },
  {
    type: 'storage',
    label: 'Stockage SSD NVMe',
    shortLabel: 'Stockage',
    description: 'Disque interne PCIe 4.0 M.2 pour le système d’exploitation et vos fichiers.',
    required: true,
  },
  {
    type: 'psu',
    label: 'Alimentation (PSU)',
    shortLabel: 'Alimentation',
    description: 'Dimensionnée avec une marge de sécurité de 30% au-dessus de la consommation estimée.',
    required: true,
  },
  {
    type: 'case',
    label: 'Boîtier PC',
    shortLabel: 'Boîtier',
    description: 'Vérifie la prise en charge du format de carte mère, de la longueur GPU et du ventirad.',
    required: true,
  },
  {
    type: 'cooler',
    label: 'Refroidissement CPU',
    shortLabel: 'Refroidissement',
    description: 'Optionnel sur les CPU sobres, recommandé pour les modèles puissants ou sous forte charge.',
    required: false,
  },
];

export type PcBuildSelection = Partial<Record<ComponentType, Product>>;

export interface CompatibilityIssue {
  id: string;
  severity: 'error' | 'warning';
  step: ComponentType;
  title: string;
  detail: string;
}

export interface BuildReport {
  estimatedWattage: number;
  recommendedPsuWatts: number;
  selectedCount: number;
  requiredCount: number;
  requiredFilledCount: number;
  isComplete: boolean;
  hasErrors: boolean;
  issues: CompatibilityIssue[];
}

export function inferComponentType(product: Product): ComponentType | null {
  if (product.componentType) return product.componentType;
  const sku = product.sku.toUpperCase();
  if (sku.includes('-CPU-')) return 'cpu';
  if (sku.includes('-GPU-')) return 'gpu';
  if (sku.includes('-MOB-')) return 'motherboard';
  if (sku.includes('-RAM-')) return 'ram';
  if (sku.includes('-SSD-') && !product.name.toLowerCase().includes('externe')) return 'storage';
  if (sku.includes('-PSU-')) return 'psu';
  if (sku.includes('-CAS-')) return 'case';
  if (sku.includes('-COL-')) return 'cooler';
  return null;
}

export function getComponentKeySummary(product: Product): string[] {
  const s = product.pcSpecs;
  const type = inferComponentType(product);
  if (!s || !type) return [];

  switch (type) {
    case 'cpu':
      return [
        s.socket ?? '',
        s.cores && s.threads ? `${s.cores}C / ${s.threads}T` : '',
        s.boostGhz ? `${s.boostGhz} GHz` : '',
        s.tdpWatts ? `${s.tdpWatts} W` : '',
      ].filter(Boolean);
    case 'motherboard':
      return [
        s.socket ?? '',
        s.ramType ?? '',
        s.formFactor ?? '',
        s.m2Slots ? `${s.m2Slots}× M.2` : '',
      ].filter(Boolean);
    case 'ram':
      return [
        s.ramType ?? '',
        s.ramCapacityGb ? `${s.ramCapacityGb} Go` : '',
        s.speedMts ? `${s.speedMts} MT/s` : '',
      ].filter(Boolean);
    case 'gpu':
      return [
        s.vramGb ? `${s.vramGb} Go VRAM` : '',
        s.gpuLengthMm ? `${s.gpuLengthMm} mm` : '',
        s.tdpWatts ? `${s.tdpWatts} W` : '',
        s.recommendedPsuWatts ? `PSU ${s.recommendedPsuWatts} W+` : '',
      ].filter(Boolean);
    case 'storage':
      return [
        s.readMbs ? `Lecture ${s.readMbs.toLocaleString('fr-FR')} Mo/s` : '',
        s.writeMbs ? `Écriture ${s.writeMbs.toLocaleString('fr-FR')} Mo/s` : '',
      ].filter(Boolean);
    case 'psu':
      return [
        s.psuWatts ? `${s.psuWatts} W` : '',
        s.efficiency ?? '',
      ].filter(Boolean);
    case 'case':
      return [
        s.supportedFormFactors ? s.supportedFormFactors.join(' / ') : '',
        s.maxGpuLengthMm ? `GPU max ${s.maxGpuLengthMm} mm` : '',
        s.maxCoolerHeightMm ? `Ventirad max ${s.maxCoolerHeightMm} mm` : '',
      ].filter(Boolean);
    case 'cooler':
      return [
        s.supportedSockets ? s.supportedSockets.join(' / ') : '',
        s.tdpWatts ? `Jusqu’à ${s.tdpWatts} W` : '',
        s.coolerHeightMm ? `${s.coolerHeightMm} mm` : '',
      ].filter(Boolean);
  }
}

export function estimateWattage(build: PcBuildSelection): {
  estimatedWattage: number;
  recommendedPsuWatts: number;
} {
  const cpuWatts = build.cpu?.pcSpecs?.tdpWatts ?? 0;
  const gpuWatts = build.gpu?.pcSpecs?.tdpWatts ?? 0;
  const ramWatts = build.ram ? 10 : 0;
  const storageWatts = build.storage ? 6 : 0;
  const coolerWatts = build.cooler ? 10 : 0;
  const baseOverhead = build.motherboard || build.cpu ? 55 : 0;

  const estimatedWattage = baseOverhead + cpuWatts + gpuWatts + ramWatts + storageWatts + coolerWatts;
  const computedRecommended =
    estimatedWattage > 0 ? Math.ceil((estimatedWattage * 1.3) / 50) * 50 : 0;
  const gpuRecommended = build.gpu?.pcSpecs?.recommendedPsuWatts ?? 0;
  const recommendedPsuWatts = Math.max(computedRecommended, gpuRecommended);

  return { estimatedWattage, recommendedPsuWatts };
}

export function evaluateBuildCompatibility(build: PcBuildSelection): BuildReport {
  const issues: CompatibilityIssue[] = [];
  const { estimatedWattage, recommendedPsuWatts } = estimateWattage(build);

  const cpu = build.cpu;
  const mobo = build.motherboard;
  const ram = build.ram;
  const gpu = build.gpu;
  const psu = build.psu;
  const pcCase = build.case;
  const cooler = build.cooler;

  // 1. CPU <-> Motherboard socket
  if (cpu?.pcSpecs?.socket && mobo?.pcSpecs?.socket && cpu.pcSpecs.socket !== mobo.pcSpecs.socket) {
    issues.push({
      id: 'socket-mismatch',
      severity: 'error',
      step: 'motherboard',
      title: 'Socket CPU / Carte mère incompatible',
      detail: `Le processeur utilise le socket ${cpu.pcSpecs.socket}, mais la carte mère est au format ${mobo.pcSpecs.socket}.`,
    });
  }

  // 2. Motherboard <-> RAM generation (DDR4 / DDR5)
  if (mobo?.pcSpecs?.ramType && ram?.pcSpecs?.ramType && mobo.pcSpecs.ramType !== ram.pcSpecs.ramType) {
    issues.push({
      id: 'ram-mismatch',
      severity: 'error',
      step: 'ram',
      title: 'Type de mémoire incompatible',
      detail: `La carte mère requiert de la ${mobo.pcSpecs.ramType}, alors que le kit sélectionné est en ${ram.pcSpecs.ramType}.`,
    });
  }

  // 3. Motherboard <-> Case form factor
  if (
    mobo?.pcSpecs?.formFactor &&
    pcCase?.pcSpecs?.supportedFormFactors &&
    !pcCase.pcSpecs.supportedFormFactors.includes(mobo.pcSpecs.formFactor)
  ) {
    issues.push({
      id: 'case-mobo-mismatch',
      severity: 'error',
      step: 'case',
      title: 'Format de carte mère non supporté par le boîtier',
      detail: `La carte mère est au format ${mobo.pcSpecs.formFactor}, mais ce boîtier accepte uniquement : ${pcCase.pcSpecs.supportedFormFactors.join(', ')}.`,
    });
  }

  // 4. GPU length vs Case clearance
  if (
    gpu?.pcSpecs?.gpuLengthMm &&
    pcCase?.pcSpecs?.maxGpuLengthMm &&
    gpu.pcSpecs.gpuLengthMm > pcCase.pcSpecs.maxGpuLengthMm
  ) {
    issues.push({
      id: 'gpu-length',
      severity: 'error',
      step: 'gpu',
      title: 'Carte graphique trop longue pour ce boîtier',
      detail: `La carte mesure ${gpu.pcSpecs.gpuLengthMm} mm, tandis que le boîtier est limité à ${pcCase.pcSpecs.maxGpuLengthMm} mm.`,
    });
  }

  // 5. Cooler socket & height & TDP
  if (
    cooler?.pcSpecs?.supportedSockets &&
    cpu?.pcSpecs?.socket &&
    !cooler.pcSpecs.supportedSockets.includes(cpu.pcSpecs.socket)
  ) {
    issues.push({
      id: 'cooler-socket',
      severity: 'error',
      step: 'cooler',
      title: 'Refroidisseur incompatible avec le socket CPU',
      detail: `Ce refroidisseur ne prend pas en charge le socket ${cpu.pcSpecs.socket}.`,
    });
  }

  if (
    cooler?.pcSpecs?.coolerHeightMm &&
    pcCase?.pcSpecs?.maxCoolerHeightMm &&
    cooler.pcSpecs.coolerHeightMm > pcCase.pcSpecs.maxCoolerHeightMm
  ) {
    issues.push({
      id: 'cooler-height',
      severity: 'error',
      step: 'cooler',
      title: 'Ventirad trop haut pour ce boîtier',
      detail: `Hauteur du refroidisseur : ${cooler.pcSpecs.coolerHeightMm} mm (maximum autorisé : ${pcCase.pcSpecs.maxCoolerHeightMm} mm).`,
    });
  }

  if (
    cooler?.pcSpecs?.tdpWatts &&
    cpu?.pcSpecs?.tdpWatts &&
    cooler.pcSpecs.tdpWatts < cpu.pcSpecs.tdpWatts
  ) {
    issues.push({
      id: 'cooler-tdp',
      severity: 'warning',
      step: 'cooler',
      title: 'Dissipation thermique juste pour ce CPU',
      detail: `Le refroidisseur est calibré pour ${cooler.pcSpecs.tdpWatts} W, alors que le processeur atteint ${cpu.pcSpecs.tdpWatts} W en charge.`,
    });
  }

  // 6. CPU without iGPU and no GPU chosen
  if (cpu && cpu.pcSpecs?.integratedGraphics === false && !gpu) {
    issues.push({
      id: 'no-igpu-no-gpu',
      severity: 'warning',
      step: 'gpu',
      title: 'Carte graphique dédiée requise',
      detail: `${cpu.name} ne possède pas de puce graphique intégrée : ajoutez une carte graphique pour obtenir un affichage vidéo.`,
    });
  }

  // 7. PSU wattage checks
  if (psu?.pcSpecs?.psuWatts) {
    if (psu.pcSpecs.psuWatts < estimatedWattage) {
      issues.push({
        id: 'psu-underpowered',
        severity: 'error',
        step: 'psu',
        title: 'Alimentation insuffisante',
        detail: `Votre configuration consomme environ ${estimatedWattage} W, au-dessus de la capacité de cette alimentation (${psu.pcSpecs.psuWatts} W).`,
      });
    } else if (psu.pcSpecs.psuWatts < recommendedPsuWatts) {
      issues.push({
        id: 'psu-margin',
        severity: 'warning',
        step: 'psu',
        title: 'Marge d’alimentation réduite',
        detail: `Nous recommandons au moins ${recommendedPsuWatts} W pour conserver une réserve confortable (${psu.pcSpecs.psuWatts} W sélectionnée).`,
      });
    }
  }

  // 8. Out-of-stock warnings
  for (const step of COMPONENT_STEPS) {
    const p = build[step.type];
    if (p && p.stockQuantity <= 0) {
      issues.push({
        id: `oos-${step.type}`,
        severity: 'warning',
        step: step.type,
        title: `${step.shortLabel} en rupture de stock`,
        detail: `${p.name} est momentanément indisponible à la commande.`,
      });
    }
  }

  const requiredSteps = COMPONENT_STEPS.filter((s) => s.required);
  const requiredFilledCount = requiredSteps.filter((s) => Boolean(build[s.type])).length;
  const selectedCount = COMPONENT_STEP_ORDER.filter((t) => Boolean(build[t])).length;

  return {
    estimatedWattage,
    recommendedPsuWatts,
    selectedCount,
    requiredCount: requiredSteps.length,
    requiredFilledCount,
    isComplete: requiredFilledCount === requiredSteps.length,
    hasErrors: issues.some((i) => i.severity === 'error'),
    issues,
  };
}

export function checkCandidateCompatibility(
  step: ComponentType,
  candidate: Product,
  currentBuild: PcBuildSelection
): { compatible: boolean; reasons: string[]; warnings: string[] } {
  const simulated: PcBuildSelection = { ...currentBuild, [step]: candidate };
  const report = evaluateBuildCompatibility(simulated);
  const stepErrors = report.issues.filter(
    (i) => i.severity === 'error' && (i.step === step || isPairRelated(i.id, step))
  );
  const stepWarnings = report.issues.filter(
    (i) => i.severity === 'warning' && (i.step === step || isPairRelated(i.id, step))
  );

  return {
    compatible: stepErrors.length === 0,
    reasons: stepErrors.map((e) => e.detail),
    warnings: stepWarnings.map((w) => w.detail),
  };
}

function isPairRelated(issueId: string, step: ComponentType): boolean {
  if (issueId === 'socket-mismatch') return step === 'cpu' || step === 'motherboard';
  if (issueId === 'ram-mismatch') return step === 'ram' || step === 'motherboard';
  if (issueId === 'case-mobo-mismatch') return step === 'case' || step === 'motherboard';
  if (issueId === 'gpu-length') return step === 'gpu' || step === 'case';
  if (issueId === 'cooler-socket') return step === 'cooler' || step === 'cpu';
  if (issueId === 'cooler-height') return step === 'cooler' || step === 'case';
  if (issueId === 'cooler-tdp') return step === 'cooler' || step === 'cpu';
  if (issueId === 'psu-underpowered' || issueId === 'psu-margin') {
    return step === 'psu' || step === 'gpu' || step === 'cpu';
  }
  return false;
}

export interface PcPreset {
  id: string;
  name: string;
  usage: string;
  productIds: Partial<Record<ComponentType, string>>;
}

export const PC_BUILD_PRESETS: PcPreset[] = [
  {
    id: 'preset-office',
    name: 'Bureautique & Dev',
    usage: 'Silencieux, sobre et évolutif AM5',
    productIds: {
      cpu: 'prd-cpu-01',
      motherboard: 'prd-mobo-01',
      ram: 'prd-006',
      storage: 'prd-ssd-01',
      psu: 'prd-psu-01',
      case: 'prd-case-01',
    },
  },
  {
    id: 'preset-gaming',
    name: 'Gaming 1440p',
    usage: 'Ryzen 7 7800X3D + RTX 4070 Super',
    productIds: {
      cpu: 'prd-cpu-02',
      motherboard: 'prd-mobo-02',
      ram: 'prd-006',
      gpu: 'prd-gpu-02',
      storage: 'prd-007',
      psu: 'prd-psu-02',
      case: 'prd-case-02',
      cooler: 'prd-cool-01',
    },
  },
  {
    id: 'preset-creator',
    name: 'Station Créateur / 3D',
    usage: '16 cœurs + 64 Go DDR5 + 16 Go VRAM',
    productIds: {
      cpu: 'prd-005',
      motherboard: 'prd-mobo-02',
      ram: 'prd-ram-03',
      gpu: 'prd-003',
      storage: 'prd-007',
      psu: 'prd-psu-03',
      case: 'prd-case-03',
      cooler: 'prd-cool-02',
    },
  },
];
