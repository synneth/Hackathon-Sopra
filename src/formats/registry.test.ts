import { describe, expect, it } from 'vitest';
import { formatList, getEngine } from './index';

describe('format registry', () => {
  it('gives every engine a label, a description, and a matching lookup', () => {
    for (const engine of formatList) {
      expect(engine.label.trim().length).toBeGreaterThan(0);
      expect(engine.description.trim().length).toBeGreaterThan(0);
      expect(getEngine(engine.id)).toBe(engine);
    }
  });
});
