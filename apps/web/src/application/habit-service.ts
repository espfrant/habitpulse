import {
  type CatppuccinColor,
  type CreateHabitInput,
  type FrequencyType,
  type HabitProps,
  type TrackingType,
  type UpdateHabitInput,
} from '../domain/habit';
import { getIsoWeekDates } from '../domain/date-utils';
import {
  buildHeatmapGrid,
  calculateHabitStats,
  type HabitStats,
  type HeatmapCell,
} from '../domain/streak-calculator';
import type { HabitRepository } from '../storage/habit-repository';

export type { HeatmapCell };

export interface WeekEntry {
  date: string;
  value: number;
  completed: boolean;
}

export interface HabitDashboardItem {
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
  currentStreak: number;
  bestStreak: number;
  completionRate30d: number;
  totalCompletions: number;
  weekEntries: WeekEntry[];
}

export interface DashboardSummary {
  activeDailyStreakSum: number;
  bestActiveStreak: number;
  bestActiveStreakUnit: 'days' | 'weeks';
  bestActiveStreakHabitName: string | null;
  completedTodayCount: number;
  totalHabitsCount: number;
  monthlyCompletionRate: number;
}

export interface DashboardResponse {
  date: string;
  weekDates: string[];
  summary: DashboardSummary;
  habits: HabitDashboardItem[];
}

export interface HeatmapResponse {
  habit: {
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
  };
  stats: HabitStats;
  cells: HeatmapCell[];
}

export interface SeedResponse {
  habitsCreated: number;
  entriesCreated: number;
  referenceDate: string;
}

export interface ImportResponse {
  habitsImported: number;
  entriesImported: number;
}

function buildDashboardItem(
  habit: HabitProps,
  entries: Array<{ entryDate: string; value: number }>,
  weekDates: string[],
  referenceDate: string,
): HabitDashboardItem {
  const stats = calculateHabitStats(habit, entries, referenceDate);
  const entryMap = new Map(entries.map((e) => [e.entryDate, e.value]));
  const target = habit.trackingType === 'boolean' ? 1 : habit.targetValue;

  const weekEntries: WeekEntry[] = weekDates.map((date) => {
    const val = entryMap.get(date) ?? 0;
    const completed = val > 0 && (habit.trackingType === 'boolean' ? val >= 1 : val >= target);
    return {
      date,
      value: val,
      completed,
    };
  });

  return {
    id: habit.id,
    name: habit.name,
    description: habit.description,
    color: habit.color,
    trackingType: habit.trackingType,
    targetValue: target,
    unit: habit.unit,
    frequencyType: habit.frequencyType,
    frequencyCount: habit.frequencyCount,
    createdAt: habit.createdAt,
    currentStreak: stats.currentStreak,
    bestStreak: stats.bestStreak,
    completionRate30d: stats.completionRate30d,
    totalCompletions: stats.totalCompletions,
    weekEntries,
  };
}

export class HabitService {
  constructor(private repository: HabitRepository) {}

  getDashboard(referenceDate: string): DashboardResponse {
    const habits = this.repository.listHabits();
    const weekDates = getIsoWeekDates(referenceDate);

    if (habits.length === 0) {
      return {
        date: referenceDate,
        weekDates,
        summary: {
          activeDailyStreakSum: 0,
          bestActiveStreak: 0,
          bestActiveStreakUnit: 'days',
          bestActiveStreakHabitName: null,
          completedTodayCount: 0,
          totalHabitsCount: 0,
          monthlyCompletionRate: 0,
        },
        habits: [],
      };
    }

    const entriesMap = this.repository.getEntriesForHabits(habits.map((h) => h.id));
    const dashboardHabits = habits.map((habit) =>
      buildDashboardItem(habit, entriesMap.get(habit.id) ?? [], weekDates, referenceDate),
    );

    const activeDailyStreakSum = dashboardHabits
      .filter((h) => h.frequencyType === 'daily')
      .reduce((sum, h) => sum + h.currentStreak, 0);

    let bestHabit: HabitDashboardItem | null = null;
    let bestEffectiveDays = 0;

    for (const h of dashboardHabits) {
      if (h.currentStreak <= 0) continue;
      const effectiveDays = h.frequencyType === 'weekly' ? h.currentStreak * 7 : h.currentStreak;
      if (effectiveDays > bestEffectiveDays) {
        bestEffectiveDays = effectiveDays;
        bestHabit = h;
      }
    }

    const bestActiveStreak = bestHabit ? bestHabit.currentStreak : 0;
    const bestActiveStreakUnit: 'days' | 'weeks' =
      bestHabit?.frequencyType === 'weekly' ? 'weeks' : 'days';
    const bestActiveStreakHabitName = bestHabit ? bestHabit.name : null;

    const completedTodayCount = dashboardHabits.filter((h) => {
      const todayEntry = h.weekEntries.find((e) => e.date === referenceDate);
      return todayEntry?.completed ?? false;
    }).length;

    const totalHabitsCount = dashboardHabits.length;
    const monthlyCompletionRate = Math.round(
      dashboardHabits.reduce((acc, h) => acc + h.completionRate30d, 0) / totalHabitsCount,
    );

    return {
      date: referenceDate,
      weekDates,
      summary: {
        activeDailyStreakSum,
        bestActiveStreak,
        bestActiveStreakUnit,
        bestActiveStreakHabitName,
        completedTodayCount,
        totalHabitsCount,
        monthlyCompletionRate,
      },
      habits: dashboardHabits,
    };
  }

  getHabitHeatmap(
    habitId: string,
    endDate: string,
    days: number = 365,
  ): HeatmapResponse | null {
    const habit = this.repository.getHabitById(habitId);
    if (!habit) return null;

    const entriesMap = this.repository.getEntriesForHabits([habitId]);
    const entries = entriesMap.get(habitId) ?? [];
    const stats = calculateHabitStats(habit, entries, endDate);
    const cells = buildHeatmapGrid(habit, entries, endDate, days);

    return {
      habit: {
        id: habit.id,
        name: habit.name,
        description: habit.description,
        color: habit.color,
        trackingType: habit.trackingType,
        targetValue: habit.trackingType === 'boolean' ? 1 : habit.targetValue,
        unit: habit.unit,
        frequencyType: habit.frequencyType,
        frequencyCount: habit.frequencyCount,
        createdAt: habit.createdAt,
      },
      stats,
      cells,
    };
  }

  createHabit(input: CreateHabitInput): HabitProps {
    if (!input.name.trim()) {
      throw new Error('Please provide a habit name');
    }
    return this.repository.createHabit(input);
  }

  updateHabit(habitId: string, input: UpdateHabitInput): HabitProps {
    if (!input.name.trim()) {
      throw new Error('Please provide a habit name');
    }
    const updated = this.repository.updateHabit(habitId, input);
    if (!updated) {
      throw new Error(`Habit with ID '${habitId}' not found`);
    }
    return updated;
  }

  deleteHabit(habitId: string): void {
    const deleted = this.repository.deleteHabit(habitId);
    if (!deleted) {
      throw new Error(`Habit with ID '${habitId}' not found`);
    }
  }

  upsertHabitEntry(habitId: string, date: string, value: number): void {
    const habit = this.repository.getHabitById(habitId);
    if (!habit) {
      throw new Error(`Habit with ID '${habitId}' not found`);
    }
    this.repository.upsertEntry(habitId, date, value);
  }

  seedDemoData(referenceDate: string): SeedResponse {
    const result = this.repository.replaceAllWithDemoData(referenceDate);
    return {
      ...result,
      referenceDate,
    };
  }

  clearAllData(): void {
    this.repository.clearAll();
  }

  exportBackupJson(): string {
    return JSON.stringify(this.repository.exportSnapshot(), null, 2);
  }

  importBackupJson(jsonText: string): ImportResponse {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('Invalid JSON file. Could not parse backup.');
    }
    return this.repository.importSnapshot(parsed);
  }
}
