import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import type { CreateHabitInput } from './domain/habit';
import type { HabitDashboardItem } from './application/habit-service';
import { useHabits } from './hooks/useHabits';
import { THEME_STORAGE_KEY, type Theme } from './theme/catppuccin';
import { Header } from './components/Header';
import { SummaryCards } from './components/SummaryCards';
import { WeeklyHabitMatrix } from './components/WeeklyHabitMatrix';
import { AnnualHeatmap } from './components/AnnualHeatmap';
import { HabitModal } from './components/HabitModal';

export function formatLocalDate(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as Theme;
      return saved === 'latte' ? 'latte' : 'mocha';
    } catch {
      return 'mocha';
    }
  });

  const todayDate = formatLocalDate();
  const [referenceDate, setReferenceDate] = useState<string>(todayDate);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false);
  const [habitToEdit, setHabitToEdit] = useState<HabitDashboardItem | null>(null);
  const [confirmAction, setConfirmAction] = useState<'seed' | 'clear' | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const {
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
  } = useHabits(referenceDate, selectedHabitId);

  const { habits, weekDates, summary, date: activeDate } = dashboard;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors for theme preference
    }
  }, [theme]);

  useEffect(() => {
    if (habits.length > 0) {
      if (!selectedHabitId || !habits.some((h) => h.id === selectedHabitId)) {
        setSelectedHabitId(habits[0]!.id);
      }
    } else {
      setSelectedHabitId(null);
    }
  }, [habits, selectedHabitId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!confirmAction) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmAction(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmAction]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'mocha' ? 'latte' : 'mocha'));
  };

  const handleOpenCreateModal = () => {
    setHabitToEdit(null);
    setIsHabitModalOpen(true);
  };

  const handleOpenEditModal = (habit: HabitDashboardItem) => {
    setHabitToEdit(habit);
    setIsHabitModalOpen(true);
  };

  const handleSubmitHabit = (input: CreateHabitInput) => {
    if (habitToEdit) {
      updateHabit(habitToEdit.id, input);
      setToast({ type: 'success', message: `Updated "${input.name}".` });
    } else {
      const created = createHabit(input);
      setSelectedHabitId(created.id);
      setToast({ type: 'success', message: `Created "${created.name}".` });
    }
  };

  const runSeedDemo = () => {
    try {
      const res = seedDemoData(activeDate);
      setToast({
        type: 'success',
        message: `Loaded ${res.habitsCreated} demo habits (${res.entriesCreated} entries).`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load demo data.',
      });
    }
  };

  const handleRequestSeedDemo = () => {
    if (habits.length === 0) {
      runSeedDemo();
    } else {
      setConfirmAction('seed');
    }
  };

  const handleExportBackup = () => {
    try {
      const json = exportBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `habitpulse-backup-${activeDate}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setToast({ type: 'success', message: 'Backup exported as JSON.' });
    } catch {
      setToast({ type: 'error', message: 'Could not export backup.' });
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const result = importBackupJson(text);
      setToast({
        type: 'success',
        message: `Imported ${result.habitsImported} habits and ${result.entriesImported} entries.`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to import backup file.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-base text-text flex flex-col font-sans transition-colors">
      <Header
        currentDate={activeDate}
        todayDate={todayDate}
        habitsCount={habits.length}
        onDateChange={setReferenceDate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenNewHabitModal={handleOpenCreateModal}
        onRequestSeedDemo={handleRequestSeedDemo}
        onRequestClearAll={() => setConfirmAction('clear')}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-8 space-y-8">
        <SummaryCards summary={summary} />

        <WeeklyHabitMatrix
          habits={habits}
          weekDates={weekDates}
          referenceDate={activeDate}
          selectedHabitId={selectedHabitId}
          onSelectHabit={setSelectedHabitId}
          onUpsertEntry={(id, date, value) => {
            try {
              upsertEntry(id, date, value);
            } catch (err) {
              setToast({
                type: 'error',
                message: err instanceof Error ? err.message : 'Could not save entry.',
              });
            }
          }}
          onEditHabit={handleOpenEditModal}
          onDeleteHabit={(id) => {
            try {
              deleteHabit(id);
              setToast({ type: 'success', message: 'Habit deleted.' });
            } catch (err) {
              setToast({
                type: 'error',
                message: err instanceof Error ? err.message : 'Could not delete habit.',
              });
            }
          }}
          onRequestSeedDemo={handleRequestSeedDemo}
          theme={theme}
        />

        <AnnualHeatmap heatmapData={heatmapData} theme={theme} />
      </main>

      <HabitModal
        isOpen={isHabitModalOpen}
        onClose={() => {
          setIsHabitModalOpen(false);
          setHabitToEdit(null);
        }}
        onSubmit={handleSubmitHabit}
        habitToEdit={habitToEdit}
        theme={theme}
      />

      {/* Destructive Action Confirmation Dialog (Seed Demo / Clear All) */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
          onClick={() => setConfirmAction(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-base border border-surface0 rounded-2xl max-w-sm w-full p-6 shadow-2xl"
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                confirmAction === 'clear' ? 'bg-red/15 text-red' : 'bg-peach/15 text-peach'
              }`}
            >
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 id="confirm-action-title" className="text-lg font-bold text-text mb-2">
              {confirmAction === 'clear' ? 'Clear All Data?' : 'Replace with Demo Data?'}
            </h3>
            <p className="text-sm text-subtext0 mb-6 leading-relaxed">
              {confirmAction === 'clear'
                ? 'This will permanently erase all habits and tracked history stored in your browser. Export a JSON backup first if you want to keep them.'
                : 'Seeding demo data will replace your existing habits and history with 5 sample habits. Export a JSON backup first if you want to keep your current data.'}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl bg-surface0 hover:bg-surface1 text-text text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction === 'clear') {
                    clearAllData();
                    setToast({ type: 'success', message: 'All browser data cleared.' });
                  } else {
                    runSeedDemo();
                  }
                  setConfirmAction(null);
                }}
                className={`px-4 py-2 rounded-xl text-on-accent text-sm font-semibold transition-colors ${
                  confirmAction === 'clear'
                    ? 'bg-red hover:bg-red/90'
                    : 'bg-peach hover:bg-peach/90'
                }`}
              >
                {confirmAction === 'clear' ? 'Confirm Clear' : 'Replace with Demo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-mantle border-red/50 text-red'
              : 'bg-mantle border-green/50 text-text'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-green flex-shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="ml-1 p-0.5 rounded text-subtext0 hover:text-text"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
