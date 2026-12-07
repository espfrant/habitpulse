import React, { useEffect, useRef, useState } from 'react';
import {
  Sun,
  Moon,
  Plus,
  Sparkles,
  Flame,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  HardDrive,
  Download,
  Upload,
  Trash2,
} from 'lucide-react';
import { addDays } from '../domain/date-utils';
import type { Theme } from '../theme/catppuccin';

interface HeaderProps {
  currentDate: string;
  todayDate: string;
  habitsCount: number;
  onDateChange: (date: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenNewHabitModal: () => void;
  onRequestSeedDemo: () => void;
  onRequestClearAll: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentDate,
  todayDate,
  habitsCount,
  onDateChange,
  theme,
  onToggleTheme,
  onOpenNewHabitModal,
  onRequestSeedDemo,
  onRequestClearAll,
  onExportBackup,
  onImportBackup,
}) => {
  const [isDataMenuOpen, setIsDataMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isDataMenuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsDataMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDataMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDataMenuOpen]);

  const formattedDate = new Date(currentDate + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
    }
    e.target.value = '';
    setIsDataMenuOpen(false);
  };

  return (
    <header className="border-b border-surface0 bg-mantle/90 backdrop-blur sticky top-0 z-30 px-4 lg:px-8 py-3.5 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mauve/20 text-mauve flex items-center justify-center shadow-sm">
            <Flame className="w-5 h-5 fill-mauve" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold tracking-tight text-xl text-text">
                HabitPulse
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-surface0 text-subtext0 font-mono font-medium">
                Local
              </span>
            </div>
            <p className="text-xs text-subtext0 hidden sm:block">Browser-First Habit Tracker</p>
          </div>
        </div>

        {/* Week / Date Navigation */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-surface0/50 border border-surface0 text-subtext0 text-sm order-3 lg:order-2 w-full lg:w-auto justify-center">
          <button
            type="button"
            aria-label="Previous week"
            title="Previous week"
            onClick={() => onDateChange(addDays(currentDate, -7))}
            className="p-1.5 rounded-lg hover:bg-surface0 text-subtext0 hover:text-text transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <label className="relative flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-surface0/70 cursor-pointer transition-colors">
            <CalendarIcon className="w-4 h-4 text-mauve flex-shrink-0" />
            <span className="font-semibold text-text whitespace-nowrap tabular-nums">
              {formattedDate}
            </span>
            <input
              type="date"
              aria-label="Reference date"
              value={currentDate}
              onChange={(e) => {
                if (e.target.value) {
                  onDateChange(e.target.value);
                }
              }}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
          </label>

          <button
            type="button"
            aria-label="Next week"
            title="Next week"
            onClick={() => onDateChange(addDays(currentDate, 7))}
            className="p-1.5 rounded-lg hover:bg-surface0 text-subtext0 hover:text-text transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {currentDate !== todayDate && (
            <button
              type="button"
              onClick={() => onDateChange(todayDate)}
              className="ml-1 px-2.5 py-1 rounded-lg bg-mauve/20 hover:bg-mauve/30 text-mauve text-xs font-semibold transition-colors"
            >
              Today
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 order-2 lg:order-3">
          {/* Data Menu (Export / Import / Seed Demo / Clear All) */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={isDataMenuOpen}
              onClick={() => setIsDataMenuOpen((prev) => !prev)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface0 hover:bg-surface1 text-text text-sm font-medium transition-colors"
            >
              <HardDrive className="w-4 h-4 text-peach" />
              <span className="hidden sm:inline">Data</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Import backup file"
            />

            {isDataMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-xl bg-mantle border border-surface0 shadow-xl py-1.5 z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportBackup();
                    setIsDataMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-sm text-text hover:bg-surface0/70 flex items-center gap-2.5 transition-colors"
                >
                  <Download className="w-4 h-4 text-sapphire" />
                  <span>Export Backup (JSON)</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-3.5 py-2 text-left text-sm text-text hover:bg-surface0/70 flex items-center gap-2.5 transition-colors"
                >
                  <Upload className="w-4 h-4 text-green" />
                  <span>Import Backup (JSON)</span>
                </button>

                <div className="my-1 border-t border-surface0/60" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsDataMenuOpen(false);
                    onRequestSeedDemo();
                  }}
                  className="w-full px-3.5 py-2 text-left text-sm text-text hover:bg-surface0/70 flex items-center gap-2.5 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-peach" />
                  <span>Seed Demo Data</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={habitsCount === 0}
                  onClick={() => {
                    setIsDataMenuOpen(false);
                    onRequestClearAll();
                  }}
                  className="w-full px-3.5 py-2 text-left text-sm text-red hover:bg-red/10 flex items-center gap-2.5 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear All Data</span>
                </button>
              </div>
            )}
          </div>

          {/* Theme Switcher Button */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'mocha' ? 'Switch to Latte' : 'Switch to Mocha'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface0 hover:bg-surface1 text-text text-sm font-medium transition-colors"
          >
            {theme === 'mocha' ? (
              <>
                <Sun className="w-4 h-4 text-yellow" />
                <span className="hidden sm:inline">Latte</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-mauve" />
                <span className="hidden sm:inline">Mocha</span>
              </>
            )}
          </button>

          {/* New Habit Button */}
          <button
            type="button"
            onClick={onOpenNewHabitModal}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-mauve hover:opacity-90 text-on-accent text-sm font-semibold shadow-sm transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New Habit</span>
          </button>
        </div>
      </div>
    </header>
  );
};
