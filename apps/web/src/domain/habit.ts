import { CATPPUCCIN_COLORS, type CatppuccinColor } from '../theme/catppuccin';

export { CATPPUCCIN_COLORS, type CatppuccinColor };

export type TrackingType = 'boolean' | 'quantitative';

export type FrequencyType = 'daily' | 'weekly';

export interface HabitProps {
  id: string;
  name: string;
  description: string | null;
  color: CatppuccinColor;
  trackingType: TrackingType;
  targetValue: number;
  unit: string | null;
  frequencyType: FrequencyType;
  frequencyCount: number;
  createdAt: string;
}

export interface HabitEntryRecord {
  entryDate: string;
  value: number;
}

export interface CreateHabitInput {
  name: string;
  description?: string | null;
  color: CatppuccinColor;
  trackingType: TrackingType;
  targetValue?: number;
  unit?: string | null;
  frequencyType: FrequencyType;
  frequencyCount?: number;
}

export type UpdateHabitInput = CreateHabitInput;

export function normalizeHabitFields(input: CreateHabitInput): {
  name: string;
  description: string | null;
  color: CatppuccinColor;
  trackingType: TrackingType;
  targetValue: number;
  unit: string | null;
  frequencyType: FrequencyType;
  frequencyCount: number;
} {
  const isBoolean = input.trackingType === 'boolean';
  const rawTarget = Number(input.targetValue ?? 1);
  const targetValue = isBoolean
    ? 1
    : Math.max(1, Number.isFinite(rawTarget) ? Math.round(rawTarget) : 1);
  const unit = isBoolean ? null : input.unit?.trim() ? input.unit.trim() : null;

  const isDaily = input.frequencyType === 'daily';
  const rawFreq = Number(input.frequencyCount ?? 1);
  const frequencyCount = isDaily
    ? 1
    : Math.min(7, Math.max(1, Number.isFinite(rawFreq) ? Math.round(rawFreq) : 1));

  return {
    name: input.name.trim(),
    description: input.description?.trim() ? input.description.trim() : null,
    color: input.color,
    trackingType: input.trackingType,
    targetValue,
    unit,
    frequencyType: input.frequencyType,
    frequencyCount,
  };
}
