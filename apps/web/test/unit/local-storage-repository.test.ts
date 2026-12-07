import { beforeEach, describe, expect, it } from 'vitest';
import {
  HABIT_STORAGE_KEY,
  LocalStorageHabitRepository,
} from '../../src/storage/habit-repository';
import { HabitService } from '../../src/application/habit-service';

describe('LocalStorageHabitRepository & HabitService', () => {
  let repo: LocalStorageHabitRepository;
  let service: HabitService;

  beforeEach(() => {
    localStorage.clear();
    repo = new LocalStorageHabitRepository(localStorage);
    service = new HabitService(repo);
  });

  it('coerces boolean and daily fields when creating and updating habits', () => {
    const created = repo.createHabit({
      name: '  Floss Teeth  ',
      description: '  ',
      color: 'teal',
      trackingType: 'boolean',
      targetValue: 50,
      unit: 'times',
      frequencyType: 'daily',
      frequencyCount: 5,
    });

    expect(created.name).toBe('Floss Teeth');
    expect(created.description).toBeNull();
    expect(created.targetValue).toBe(1);
    expect(created.unit).toBeNull();
    expect(created.frequencyCount).toBe(1);

    const updated = repo.updateHabit(created.id, {
      name: 'Read Book',
      description: 'Evening reading',
      color: 'sapphire',
      trackingType: 'quantitative',
      targetValue: 25,
      unit: 'pages',
      frequencyType: 'weekly',
      frequencyCount: 4,
    });

    expect(updated?.id).toBe(created.id);
    expect(updated?.createdAt).toBe(created.createdAt);
    expect(updated?.targetValue).toBe(25);
    expect(updated?.unit).toBe('pages');
    expect(updated?.frequencyCount).toBe(4);
  });

  it('upserts entries, removes entry when value is 0, and cascades deleteHabit', () => {
    const habit = repo.createHabit({
      name: 'Meditation',
      color: 'green',
      trackingType: 'boolean',
      frequencyType: 'daily',
    });

    repo.upsertEntry(habit.id, '2026-11-10', 1);
    expect(repo.getEntriesForHabits([habit.id]).get(habit.id)).toEqual([
      { entryDate: '2026-11-10', value: 1 },
    ]);

    repo.upsertEntry(habit.id, '2026-11-10', 0);
    expect(repo.getEntriesForHabits([habit.id]).get(habit.id)).toBeUndefined();

    repo.upsertEntry(habit.id, '2026-11-11', 1);
    expect(repo.deleteHabit(habit.id)).toBe(true);
    expect(repo.listHabits()).toHaveLength(0);
    expect(repo.getEntriesForHabits([habit.id]).get(habit.id)).toBeUndefined();
  });

  it('recovers safely when localStorage contains corrupted JSON', () => {
    localStorage.setItem(HABIT_STORAGE_KEY, '{not valid json');
    expect(repo.listHabits()).toEqual([]);

    localStorage.setItem(HABIT_STORAGE_KEY, JSON.stringify({ version: 99, habits: [] }));
    expect(repo.listHabits()).toEqual([]);
  });

  it('exports and imports JSON snapshot without losing data on invalid imports', () => {
    const habit = service.createHabit({
      name: 'Deep Work',
      color: 'mauve',
      trackingType: 'quantitative',
      targetValue: 4,
      unit: 'hours',
      frequencyType: 'daily',
    });
    service.upsertHabitEntry(habit.id, '2026-11-11', 4);

    const backupJson = service.exportBackupJson();

    // Attempt invalid import -> must throw and keep existing habit intact
    expect(() => service.importBackupJson('{"version":2}')).toThrow(/Unsupported backup version/);
    expect(repo.listHabits()).toHaveLength(1);

    // Clear and restore from backup
    service.clearAllData();
    expect(repo.listHabits()).toHaveLength(0);

    const imported = service.importBackupJson(backupJson);
    expect(imported).toEqual({ habitsImported: 1, entriesImported: 1 });
    expect(repo.listHabits()[0]?.name).toBe('Deep Work');
    expect(repo.getEntriesForHabits([habit.id]).get(habit.id)).toEqual([
      { entryDate: '2026-11-11', value: 4 },
    ]);
  });

  it('reports bestActiveStreakUnit accurately in DashboardSummary for weekly vs daily leaders', () => {
    const weeklyHabit = service.createHabit({
      name: 'Strength Training',
      color: 'peach',
      trackingType: 'boolean',
      frequencyType: 'weekly',
      frequencyCount: 2,
    });
    // 3 consecutive weeks (21 effective days)
    for (const date of [
      '2026-10-26',
      '2026-10-28',
      '2026-11-02',
      '2026-11-04',
      '2026-11-09',
      '2026-11-11',
    ]) {
      service.upsertHabitEntry(weeklyHabit.id, date, 1);
    }

    const dailyHabit = service.createHabit({
      name: 'Meditation',
      color: 'teal',
      trackingType: 'boolean',
      frequencyType: 'daily',
    });
    service.upsertHabitEntry(dailyHabit.id, '2026-11-11', 1);

    const dashboard = service.getDashboard('2026-11-11');
    expect(dashboard.summary.bestActiveStreak).toBe(3);
    expect(dashboard.summary.bestActiveStreakUnit).toBe('weeks');
    expect(dashboard.summary.bestActiveStreakHabitName).toBe('Strength Training');
  });
});
