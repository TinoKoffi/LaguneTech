import { ComponentType, Product } from '../types';
import { getEffectivePrice } from './format';
import { COMPONENT_STEP_ORDER, evaluateBuildCompatibility, PcBuildSelection } from './pcCompatibility';

export interface SavedPcBuild {
  id: string;
  name: string;
  productIds: Partial<Record<ComponentType, string>>;
  componentCount: number;
  totalFcfa: number;
  estimatedWattage: number;
  hasErrors: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'lagunetech_ci_saved_builds_v1';

export function loadSavedPcBuilds(): SavedPcBuild[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedPcBuilds(builds: SavedPcBuild[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(builds));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function savePcBuild(name: string, build: PcBuildSelection): SavedPcBuild[] {
  const report = evaluateBuildCompatibility(build);
  const productIds: Partial<Record<ComponentType, string>> = {};
  let totalFcfa = 0;

  for (const type of COMPONENT_STEP_ORDER) {
    const p = build[type];
    if (p) {
      productIds[type] = p.id;
      totalFcfa += getEffectivePrice(p.priceFcfa, p.promoPriceFcfa);
    }
  }

  const entry: SavedPcBuild = {
    id: `bld-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: name.trim(),
    productIds,
    componentCount: report.selectedCount,
    totalFcfa,
    estimatedWattage: report.estimatedWattage,
    hasErrors: report.hasErrors,
    createdAt: new Date().toISOString(),
  };

  const next = [entry, ...loadSavedPcBuilds()].slice(0, 20);
  persistSavedPcBuilds(next);
  return next;
}

export function deleteSavedPcBuild(id: string): SavedPcBuild[] {
  const next = loadSavedPcBuilds().filter((b) => b.id !== id);
  persistSavedPcBuilds(next);
  return next;
}

export function rehydratePcBuild(
  saved: SavedPcBuild,
  products: Product[]
): PcBuildSelection {
  const selection: PcBuildSelection = {};
  for (const type of COMPONENT_STEP_ORDER) {
    const pid = saved.productIds[type];
    if (pid) {
      const found = products.find((p) => p.id === pid && p.isPublished);
      if (found) selection[type] = found;
    }
  }
  return selection;
}

export function savePendingBuildToLocalStorage(
  productIds: Partial<Record<ComponentType, string>>
): void {
  try {
    window.localStorage.setItem('lagunetech_ci_pc_build_v1', JSON.stringify(productIds));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
