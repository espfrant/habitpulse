import {
  CATPPUCCIN_COLORS,
  normalizeHabitFields,
  type CatppuccinColor,
  type CreateHabitInput,
  type HabitEntryRecord,
  type HabitProps,
  type UpdateHabitInput,
} from '../domain/habit';
import { generateDemoDataset } from '../domain/demo-seeder';

export const HABIT_STORAGE_KEY = 'habitpulse:data:v1';

const DATE_ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export interface PersistedHabitStoreV1 {
  version: 1;
  habits: HabitProps[];
  entries: Record<string, Record<string, number>>;
}

export interface HabitRepository {
  listHabits(): HabitProps[];
  getHabitById(habitId: string): HabitProps | null;
  createHabit(input: CreateHabitInput): HabitProps;
  updateHabit(habitId: string, input: UpdateHabitInput): HabitProps | null;
  deleteHabit(habitId: string): boolean;
  getEntriesForHabits(
    habitIds: string[],
    startDate?: string,
    endDate?: string,
  ): Map<string, HabitEntryRecord[]>;
  upsertEntry(habitId: string, date: string, value: number): void;
  replaceAllWithDemoData(referenceDate: string): {
    habitsCreated: number;
    entriesCreated: number;
  };
  clearAll(): void;
  exportSnapshot(): PersistedHabitStoreV1;
  importSnapshot(raw: unknown): {
    habitsImported: number;
    entriesImported: number;
  };
}

function emptyStore(): PersistedHabitStoreV1 {
  return {
    version: 1,
    habits: [],
    entries: {},
  };
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function resolveDefaultStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or blocked storage access
  }
  return null;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isCatppuccinColor(val: unknown): val is CatppuccinColor {
  return typeof val === 'string' && (CATPPUCCIN_COLORS as readonly string[]).includes(val);
}

export class LocalStorageHabitRepository implements HabitRepository {
  private storage: Storage | null;
  private memoryFallback: PersistedHabitStoreV1 = emptyStore();

  constructor(storage?: Storage | null) {
    this.storage = storage === undefined ? resolveDefaultStorage() : storage;
  }

  private readStore(): PersistedHabitStoreV1 {
    if (!this.storage) {
      return {
        version: 1,
        habits: this.memoryFallback.habits.map((h) => ({ ...h })),
        entries: structuredClone(this.memoryFallback.entries),
      };
    }

    try {
      const raw = this.storage.getItem(HABIT_STORAGE_KEY);
      if (!raw) return emptyStore();

      const parsed: unknown = JSON.parse(raw);
      if (
        !isPlainRecord(parsed) ||
        parsed.version !== 1 ||
        !Array.isArray(parsed.habits) ||
        !isPlainRecord(parsed.entries)
      ) {
        return emptyStore();
      }

      return {
        version: 1,
        habits: parsed.habits as HabitProps[],
        entries: parsed.entries as Record<string, Record<string, number>>,
      };
    } catch {
      return emptyStore();
    }
  }

  private writeStore(store: PersistedHabitStoreV1): void {
    if (!this.storage) {
      this.memoryFallback = {
        version: 1,
        habits: store.habits.map((h) => ({ ...h })),
        entries: structuredClone(store.entries),
      };
      return;
    }

    try {
      this.storage.setItem(HABIT_STORAGE_KEY, JSON.stringify(store));
    } catch {
      throw new Error('Could not save data: browser storage is full or unavailable.');
    }
  }

  listHabits(): HabitProps[] {
    const store = this.readStore();
    return [...store.habits].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  getHabitById(habitId: string): HabitProps | null {
    const store = this.readStore();
    return store.habits.find((h) => h.id === habitId) ?? null;
  }

  createHabit(input: CreateHabitInput): HabitProps {
    const store = this.readStore();
    const normalized = normalizeHabitFields(input);
    const habit: HabitProps = {
      id: generateId(),
      ...normalized,
      createdAt: new Date().toISOString(),
    };
    store.habits.push(habit);
    this.writeStore(store);
    return habit;
  }

  updateHabit(habitId: string, input: UpdateHabitInput): HabitProps | null {
    const store = this.readStore();
    const idx = store.habits.findIndex((h) => h.id === habitId);
    if (idx === -1) return null;

    const existing = store.habits[idx]!;
    const normalized = normalizeHabitFields(input);
    const updated: HabitProps = {
      ...existing,
      ...normalized,
    };
    store.habits[idx] = updated;
    this.writeStore(store);
    return updated;
  }

  deleteHabit(habitId: string): boolean {
    const store = this.readStore();
    const initialLength = store.habits.length;
    store.habits = store.habits.filter((h) => h.id !== habitId);
    if (store.habits.length === initialLength) {
      return false;
    }
    delete store.entries[habitId];
    this.writeStore(store);
    return true;
  }

  getEntriesForHabits(
    habitIds: string[],
    startDate?: string,
    endDate?: string,
  ): Map<string, HabitEntryRecord[]> {
    const result = new Map<string, HabitEntryRecord[]>();
    if (habitIds.length === 0) return result;

    const store = this.readStore();
    for (const habitId of habitIds) {
      const habitEntries = store.entries[habitId];
      if (!habitEntries) continue;

      const records: HabitEntryRecord[] = [];
      for (const [entryDate, value] of Object.entries(habitEntries)) {
        if (startDate && entryDate < startDate) continue;
        if (endDate && entryDate > endDate) continue;
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
          records.push({ entryDate, value });
        }
      }
      records.sort((a, b) => a.entryDate.localeCompare(b.entryDate));
      result.set(habitId, records);
    }

    return result;
  }

  upsertEntry(habitId: string, date: string, value: number): void {
    const store = this.readStore();
    if (!store.entries[habitId]) {
      store.entries[habitId] = {};
    }

    if (value <= 0 || !Number.isFinite(value)) {
      delete store.entries[habitId]![date];
      if (Object.keys(store.entries[habitId]!).length === 0) {
        delete store.entries[habitId];
      }
    } else {
      store.entries[habitId]![date] = Math.round(value);
    }

    this.writeStore(store);
  }

  replaceAllWithDemoData(referenceDate: string): {
    habitsCreated: number;
    entriesCreated: number;
  } {
    const dataset = generateDemoDataset(referenceDate);
    const store = emptyStore();
    let entriesCreated = 0;
    const baseTime = Date.now();

    dataset.habits.forEach((demoHabit, idx) => {
      const id = generateId();
      const normalized = normalizeHabitFields({
        name: demoHabit.name,
        description: demoHabit.description,
        color: demoHabit.color,
        trackingType: demoHabit.trackingType,
        targetValue: demoHabit.targetValue,
        unit: demoHabit.unit,
        frequencyType: demoHabit.frequencyType,
        frequencyCount: demoHabit.frequencyCount,
      });

      store.habits.push({
        id,
        ...normalized,
        // Preserve deterministic ordering across createdAt sorts
        createdAt: new Date(baseTime + idx).toISOString(),
      });

      if (demoHabit.entries.length > 0) {
        const entryMap: Record<string, number> = {};
        for (const entry of demoHabit.entries) {
          if (entry.value > 0) {
            entryMap[entry.entryDate] = entry.value;
            entriesCreated++;
          }
        }
        store.entries[id] = entryMap;
      }
    });

    this.writeStore(store);
    return {
      habitsCreated: store.habits.length,
      entriesCreated,
    };
  }

  clearAll(): void {
    this.writeStore(emptyStore());
  }

  exportSnapshot(): PersistedHabitStoreV1 {
    const store = this.readStore();
    return {
      version: 1,
      habits: store.habits.map((h) => ({ ...h })),
      entries: structuredClone(store.entries),
    };
  }

  importSnapshot(raw: unknown): {
    habitsImported: number;
    entriesImported: number;
  } {
    if (!isPlainRecord(raw)) {
      throw new Error('Invalid backup file: expected a JSON object.');
    }
    if (raw.version !== 1) {
      throw new Error('Unsupported backup version. Expected version 1.');
    }
    if (!Array.isArray(raw.habits) || !isPlainRecord(raw.entries)) {
      throw new Error('Invalid backup file: missing habits array or entries map.');
    }

    const validatedHabits: HabitProps[] = [];
    const validHabitIds = new Set<string>();

    for (const item of raw.habits) {
      if (!isPlainRecord(item)) {
        throw new Error('Invalid backup file: malformed habit entry.');
      }
      if (typeof item.id !== 'string' || !item.id.trim()) {
        throw new Error('Invalid backup file: habit is missing a valid id.');
      }
      if (typeof item.name !== 'string' || !item.name.trim()) {
        throw new Error('Invalid backup file: habit is missing a name.');
      }
      if (!isCatppuccinColor(item.color)) {
        throw new Error(`Invalid backup file: unsupported color "${String(item.color)}".`);
      }
      if (item.trackingType !== 'boolean' && item.trackingType !== 'quantitative') {
        throw new Error('Invalid backup file: invalid trackingType.');
      }
      if (item.frequencyType !== 'daily' && item.frequencyType !== 'weekly') {
        throw new Error('Invalid backup file: invalid frequencyType.');
      }

      const normalized = normalizeHabitFields({
        name: item.name,
        description: typeof item.description === 'string' ? item.description : null,
        color: item.color,
        trackingType: item.trackingType,
        targetValue: typeof item.targetValue === 'number' ? item.targetValue : 1,
        unit: typeof item.unit === 'string' ? item.unit : null,
        frequencyType: item.frequencyType,
        frequencyCount: typeof item.frequencyCount === 'number' ? item.frequencyCount : 1,
      });

      const createdAt =
        typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt))
          ? item.createdAt
          : new Date().toISOString();

      const id = item.id.trim();
      if (validHabitIds.has(id)) {
        throw new Error(`Invalid backup file: duplicate habit id "${id}".`);
      }
      validHabitIds.add(id);

      validatedHabits.push({
        id,
        ...normalized,
        createdAt,
      });
    }

    const validatedEntries: Record<string, Record<string, number>> = {};
    let entriesImported = 0;

    for (const [habitId, habitEntries] of Object.entries(raw.entries)) {
      if (!validHabitIds.has(habitId)) continue; // Ignore orphan entries safely
      if (!isPlainRecord(habitEntries)) {
        throw new Error(`Invalid backup file: entries for "${habitId}" must be an object.`);
      }

      const cleanMap: Record<string, number> = {};
      for (const [dateStr, val] of Object.entries(habitEntries)) {
        if (!DATE_ISO_REGEX.test(dateStr)) {
          throw new Error(`Invalid backup file: malformed date "${dateStr}".`);
        }
        if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
          throw new Error(`Invalid backup file: invalid entry value for ${dateStr}.`);
        }
        if (val > 0) {
          cleanMap[dateStr] = Math.round(val);
          entriesImported++;
        }
      }
      if (Object.keys(cleanMap).length > 0) {
        validatedEntries[habitId] = cleanMap;
      }
    }

    const nextStore: PersistedHabitStoreV1 = {
      version: 1,
      habits: validatedHabits,
      entries: validatedEntries,
    };

    this.writeStore(nextStore);
    return {
      habitsImported: validatedHabits.length,
      entriesImported,
    };
  }
}
