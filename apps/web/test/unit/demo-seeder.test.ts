import { describe, expect, it } from 'vitest';
import { generateDemoDataset } from '../../src/domain/demo-seeder';

describe('generateDemoDataset', () => {
  it('generates 5 curated Catppuccin habits and 365 days of historical entries', () => {
    const dataset = generateDemoDataset('2026-11-11');
    expect(dataset.habits).toHaveLength(5);
    expect(dataset.habits.some((h) => h.trackingType === 'quantitative')).toBe(true);
    expect(dataset.habits.some((h) => h.frequencyType === 'weekly')).toBe(true);
    for (const habit of dataset.habits) {
      expect(habit.entries.length).toBeGreaterThan(100);
      expect(habit.entries.every((e) => e.entryDate <= '2026-11-11')).toBe(true);
    }
  });

  it('is completely deterministic for identical referenceDate', () => {
    const ds1 = generateDemoDataset('2026-11-11');
    const ds2 = generateDemoDataset('2026-11-11');
    expect(ds1).toEqual(ds2);
  });
});
