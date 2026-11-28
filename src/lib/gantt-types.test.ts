import { describe, expect, it } from 'bun:test';
import { rollupParentDates } from './gantt-store';
import { dateOnlyRecord, parseDateValue, toDateString, type GanttTask } from './gantt-types';
import { defaultWorkCalendar } from './work-calendar';

describe('Gantt date-only handling', () => {
  it('parses a YYYY-MM-DD value as the same local calendar date', () => {
    const parsed = parseDateValue('2026-12-30');
    if (!parsed) throw new Error('Expected a valid date');

    expect([parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate()]).toEqual([2026, 12, 30]);
  });

  it('serializes task dates as YYYY-MM-DD without a UTC timestamp', () => {
    const localDate = new Date(2026, 11, 30);
    const record = dateOnlyRecord({ start: localDate, baselineStart: localDate, actualEnd: null });

    expect(JSON.parse(JSON.stringify(record))).toEqual({
      start: '2026-12-30',
      baselineStart: '2026-12-30',
      actualEnd: null,
    });
  });

  it('keeps the existing local-calendar interpretation of legacy timestamps', () => {
    const legacyValue = '2026-12-30T00:00:00.000Z';
    const parsed = parseDateValue(legacyValue);
    if (!parsed) throw new Error('Expected a valid legacy timestamp');

    expect(toDateString(parsed)).toBe(toDateString(new Date(legacyValue)));
  });

  it('normalizes date-only task records before scheduling and rollups', () => {
    const importedTask = {
      id: 1,
      name: 'Date-only import',
      start: '2026-12-30',
      end: '2026-12-31',
      baselineStart: '2026-12-28',
      baselineEnd: '2026-12-29',
      actualStart: '2026-12-30',
      actualEnd: null,
      progress: 0,
      resources: [],
      dependencies: [],
      parentId: null,
      expanded: false,
      level: 0,
    } as unknown as GanttTask;
    const normalized = rollupParentDates([importedTask], defaultWorkCalendar)[0];
    if (!normalized || !(normalized.start instanceof Date) || !(normalized.baselineStart instanceof Date)) {
      throw new Error('Expected date-only fields to be normalized to Date values');
    }

    expect(toDateString(normalized.start)).toBe('2026-12-30');
    expect(toDateString(normalized.end)).toBe('2026-12-31');
    expect(toDateString(normalized.baselineStart)).toBe('2026-12-28');
    expect(toDateString(normalized.baselineEnd as Date)).toBe('2026-12-29');
    expect(normalized.actualEnd).toBeNull();
  });
});