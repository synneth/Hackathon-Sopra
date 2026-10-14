import type { FormatEngine, FormatId } from '../types';
import { league } from './league';
import { roundRobin } from './roundRobin';
import { singleElimination } from './singleElimination';
import { swiss } from './swiss';

const registry: Record<FormatId, FormatEngine> = {
  'single-elimination': singleElimination,
  'round-robin': roundRobin,
  league,
  swiss,
};

export function getEngine(format: FormatId): FormatEngine {
  return registry[format];
}

export const formatList: FormatEngine[] = Object.values(registry);
