import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App, { formatLocalDate } from '../src/App';
import { getIsoWeekDates } from '../src/domain/date-utils';
import { HABIT_STORAGE_KEY } from '../src/storage/habit-repository';

describe('HabitPulse Web App (Browser-Only LocalStorage)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('renders empty state, seeds demo data into localStorage, persists across remount, and switches themes', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    expect(screen.getByText('No habits tracked yet.')).toBeInTheDocument();

    // Clicking Load Demo Habits when empty seeds immediately without overwrite confirmation
    await user.click(screen.getByRole('button', { name: /load demo habits/i }));

    await waitFor(() => {
      const table = screen.getByRole('table');
      expect(within(table).getByText('Deep Work Architecture')).toBeInTheDocument();
      expect(within(table).getByText('Strength Training')).toBeInTheDocument();
    });

    expect(localStorage.getItem(HABIT_STORAGE_KEY)).toBeTruthy();

    // Default theme is Mocha, switch to Latte and back
    expect(document.documentElement.getAttribute('data-theme')).toBe('mocha');
    await user.click(screen.getByRole('button', { name: /switch to latte/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('latte');
    expect(localStorage.getItem('habitpulse-theme')).toBe('latte');

    await user.click(screen.getByRole('button', { name: /switch to mocha/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('mocha');

    // Unmount and remount to prove persistence in localStorage
    unmount();
    render(<App />);
    const remountedTable = screen.getByRole('table');
    expect(within(remountedTable).getByText('Deep Work Architecture')).toBeInTheDocument();
    expect(within(remountedTable).getByText('Strength Training')).toBeInTheDocument();
  });

  it('creates, edits, logs boolean/quantitative entries, and deletes habits in localStorage', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Create a quantitative weekly habit via HabitModal
    await user.click(screen.getByRole('button', { name: /^New Habit$/i }));
    expect(screen.getByRole('heading', { name: /create new habit/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/habit name/i), 'Read Philosophy');
    await user.type(screen.getByLabelText(/description/i), 'Meditations');
    await user.click(screen.getByLabelText(/quantitative/i));

    const targetInput = screen.getByLabelText(/target value/i);
    await user.clear(targetInput);
    await user.type(targetInput, '20');

    await user.type(screen.getByLabelText(/unit/i), 'pages');
    await user.click(screen.getByLabelText(/weekly/i));

    const freqInput = screen.getByLabelText(/times per week/i);
    await user.clear(freqInput);
    await user.type(freqInput, '4');

    await user.click(screen.getByRole('button', { name: /peach/i }));
    await user.click(screen.getByRole('button', { name: /create habit/i }));

    const table = screen.getByRole('table');
    expect(within(table).getByText('Read Philosophy')).toBeInTheDocument();
    expect(within(table).getByText('0 wks (0/4)')).toBeInTheDocument();
    expect(screen.getByText('Target: 20 pages • 4x/wk')).toBeInTheDocument();

    // Reopen New Habit modal and verify form fields were reset, then close with Escape
    await user.click(screen.getByRole('button', { name: /^New Habit$/i }));
    expect(screen.getByLabelText(/habit name/i)).toHaveValue('');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Log exact quantitative value via popover for today
    const today = formatLocalDate();
    const stored = JSON.parse(localStorage.getItem(HABIT_STORAGE_KEY)!);
    const habitId = stored.habits[0].id as string;

    await user.click(screen.getByTestId(`cell-${habitId}-${today}`));
    const exactInput = screen.getByLabelText(new RegExp(`Value for Read Philosophy on ${today}`));
    await user.clear(exactInput);
    await user.type(exactInput, '25');
    await user.click(screen.getByRole('button', { name: /^Save$/i }));

    expect(within(table).getByText('0 wks (1/4)')).toBeInTheDocument();

    // Complete 3 more days in the same ISO week using the Goal preset button -> 1 week streak
    const weekDates = getIsoWeekDates(today).filter((d) => d !== today).slice(0, 3);
    for (const d of weekDates) {
      await user.click(screen.getByTestId(`cell-${habitId}-${d}`));
      await user.click(screen.getByRole('button', { name: /^Goal$/i }));
    }

    expect(within(table).getByText('1 wks (4/4)')).toBeInTheDocument();
    expect(screen.getAllByText('1 weeks').length).toBeGreaterThanOrEqual(1);

    // Edit habit and preserve logged entry
    await user.click(screen.getByTestId(`edit-${habitId}`));
    expect(screen.getByRole('heading', { name: /edit habit/i })).toBeInTheDocument();

    const nameField = screen.getByLabelText(/habit name/i);
    await user.clear(nameField);
    await user.type(nameField, 'Read Stoicism');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(within(table).getByText('Read Stoicism')).toBeInTheDocument();
    expect(within(table).getByText('1 wks (4/4)')).toBeInTheDocument();

    // Delete habit with confirmation modal
    await user.click(screen.getByTestId(`delete-${habitId}`));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /confirm delete/i }));

    expect(within(table).queryByText('Read Stoicism')).not.toBeInTheDocument();
    expect(screen.getByText('No habits tracked yet.')).toBeInTheDocument();
  });

  it('supports week navigation (Previous week, Today, Next week) and destructive Data confirmations', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Seed initially (empty)
    await user.click(screen.getByRole('button', { name: /load demo habits/i }));
    const table = screen.getByRole('table');
    expect(within(table).getByText('Deep Work Architecture')).toBeInTheDocument();

    // Navigate to previous week -> Today button appears
    await user.click(screen.getByRole('button', { name: /previous week/i }));
    const todayBtn = screen.getByRole('button', { name: /^Today$/i });
    expect(todayBtn).toBeInTheDocument();

    await user.click(todayBtn);
    expect(screen.queryByRole('button', { name: /^Today$/i })).not.toBeInTheDocument();

    // Clicking Seed Demo via Data menu when habits already exist prompts confirmation
    await user.click(screen.getByRole('button', { name: /data/i }));
    await user.click(screen.getByRole('menuitem', { name: /seed demo data/i }));
    expect(screen.getByRole('heading', { name: /replace with demo data/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel/i }));

    // Clear All Data prompts confirmation and wipes storage
    await user.click(screen.getByRole('button', { name: /data/i }));
    await user.click(screen.getByRole('menuitem', { name: /clear all data/i }));
    expect(screen.getByRole('heading', { name: /clear all data/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm clear/i }));

    expect(screen.getByText('No habits tracked yet.')).toBeInTheDocument();
  });

  it('formats local calendar dates without UTC timestamp conversion shifts', () => {
    const lateNightDate = new Date(2026, 10, 11, 23, 45, 0);
    expect(formatLocalDate(lateNightDate)).toBe('2026-11-11');

    const earlyMorningDate = new Date(2026, 10, 11, 0, 15, 0);
    expect(formatLocalDate(earlyMorningDate)).toBe('2026-11-11');
  });
});
