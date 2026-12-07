import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CreateHabitInput, HabitProps, UpdateHabitInput } from '../domain/habit';
import {
  HabitService,
  type DashboardResponse,
  type HeatmapResponse,
  type ImportResponse,
  type SeedResponse,
} from '../application/habit-service';
import {
  HABIT_STORAGE_KEY,
  LocalStorageHabitRepository,
  type HabitRepository,
} from '../storage/habit-repository';

export function useHabits(
  referenceDate: string,
  selectedHabitId: string | null,
  repository?: HabitRepository,
) {
  const service = useMemo(
    () => new HabitService(repository ?? new LocalStorageHabitRepository()),
    [repository],
  );

  const [revision, setRevision] = useState(0);

  const bumpRevision = useCallback(() => {
    setRevision((prev) => prev + 1);
  }, []);

  // Sync changes across open browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === HABIT_STORAGE_KEY || event.key === null) {
        bumpRevision();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [bumpRevision]);

  const dashboard: DashboardResponse = useMemo(() => {
    void revision;
    return service.getDashboard(referenceDate);
  }, [service, referenceDate, revision]);

  const heatmapData: HeatmapResponse | null = useMemo(() => {
    void revision;
    if (!selectedHabitId) return null;
    return service.getHabitHeatmap(selectedHabitId, referenceDate, 365);
  }, [service, selectedHabitId, referenceDate, revision]);

  const createHabit = useCallback(
    (input: CreateHabitInput): HabitProps => {
      const created = service.createHabit(input);
      bumpRevision();
      return created;
    },
    [service, bumpRevision],
  );

  const updateHabit = useCallback(
    (habitId: string, input: UpdateHabitInput): HabitProps => {
      const updated = service.updateHabit(habitId, input);
      bumpRevision();
      return updated;
    },
    [service, bumpRevision],
  );

  const deleteHabit = useCallback(
    (habitId: string): void => {
      service.deleteHabit(habitId);
      bumpRevision();
    },
    [service, bumpRevision],
  );

  const upsertEntry = useCallback(
    (habitId: string, date: string, value: number): void => {
      service.upsertHabitEntry(habitId, date, value);
      bumpRevision();
    },
    [service, bumpRevision],
  );

  const seedDemoData = useCallback(
    (date: string): SeedResponse => {
      const res = service.seedDemoData(date);
      bumpRevision();
      return res;
    },
    [service, bumpRevision],
  );

  const clearAllData = useCallback((): void => {
    service.clearAllData();
    bumpRevision();
  }, [service, bumpRevision]);

  const exportBackupJson = useCallback((): string => {
    return service.exportBackupJson();
  }, [service]);

  const importBackupJson = useCallback(
    (jsonText: string): ImportResponse => {
      const res = service.importBackupJson(jsonText);
      bumpRevision();
      return res;
    },
    [service, bumpRevision],
  );

  return {
    dashboard,
    heatmapData,
    createHabit,
    updateHabit,
    deleteHabit,
    upsertEntry,
    seedDemoData,
    clearAllData,
    exportBackupJson,
    importBackupJson,
  };
}
