export type LinkType = 'FS' | 'SS' | 'FF' | 'SF';

export interface Resource {
  id: string;
  name: string;
  color: string;
  avatar?: string;
}

export interface Dependency {
  predecessorId: number;
  type: LinkType;
  lag: number; // in days
}

export interface GanttTask {
  id: number;
  name: string;
  start: Date;
  end: Date;
  progress: number;
  resources: string[]; // resource IDs
  dependencies: Dependency[];
  parentId: number | null;
  expanded: boolean;
  level: number;
  // Informational tracking dates — never affect scheduling or dependencies
  baselineStart?: Date | null;
  baselineEnd?: Date | null;
  actualStart?: Date | null;
  actualEnd?: Date | null;
}


export interface FlatTask extends GanttTask {
  hasChildren: boolean;
  visible: boolean;
}

const DATE_FIELDS = new Set(['start', 'end', 'baselineStart', 'baselineEnd', 'actualStart', 'actualEnd']);

/** Parse date-only values as local calendar dates; keep timestamp semantics for legacy records. */
export function parseDateValue(value: unknown): Date | null {
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  if (typeof value !== 'string' || value.trim() === '') return null;

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const date = new Date(0);
    date.setFullYear(year, month - 1, day);
    date.setHours(0, 0, 0, 0);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
  }

  const timestamp = new Date(value);
  return isNaN(timestamp.getTime()) ? null : timestamp;
}

/** Copy a record while representing task date fields as YYYY-MM-DD JSON values. */
export function dateOnlyRecord(value: object): Record<string, unknown> {
  const record = Object.assign({}, value) as Record<string, unknown>;
  DATE_FIELDS.forEach(field => {
    const fieldValue = record[field];
    if (fieldValue === null || fieldValue === undefined || fieldValue === '') return;
    const date = parseDateValue(fieldValue);
    if (date) record[field] = toDateString(date);
  });
  return record;
}

export function parsePredecessorString(input: string): Dependency[] {
  if (!input.trim()) return [];
  const parts = input.split(',').map(s => s.trim());
  const deps: Dependency[] = [];
  for (const part of parts) {
    const match = part.match(/^(\d+)(FS|SS|FF|SF)?([+-]\d+d)?$/i);
    if (match) {
      const predecessorId = parseInt(match[1]);
      const type = (match[2]?.toUpperCase() as LinkType) || 'FS';
      const lag = match[3] ? parseInt(match[3].replace('d', '')) : 0;
      deps.push({ predecessorId, type, lag });
    }
  }
  return deps;
}

export function dependencyToString(deps: Dependency[]): string {
  return deps.map(d => {
    let s = `${d.predecessorId}${d.type}`;
    if (d.lag > 0) s += `+${d.lag}d`;
    else if (d.lag < 0) s += `${d.lag}d`;
    return s;
  }).join(', ');
}

export function getDuration(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function toDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
