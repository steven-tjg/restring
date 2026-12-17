import { racquetTitle, stringNames } from './catalog';
import { endLabel, formatGauge, resolveGauges, toDateStr } from './restring';
import type { Profile, Racquet, Session, StringJob } from './types';

function csvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) lines.push(row.map(csvCell).join(','));
  return lines.join('\r\n');
}

export function buildJsonExport(
  profile: Profile | null,
  racquets: Racquet[],
  stringJobs: StringJob[],
  sessions: Session[],
  now: Date = new Date(),
): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: now.toISOString(),
      profile,
      racquets,
      stringJobs,
      sessions,
    },
    null,
    2,
  );
}

export function buildStringJobsCsv(racquets: Racquet[], stringJobs: StringJob[]): string {
  const racquetMap = new Map(racquets.map((r) => [r.id, racquetTitle(r)]));
  const headers = [
    'Strung Date',
    'Cut Date',
    'Status',
    'End Reason',
    'Racquet',
    'Setup',
    'Mains',
    'Mains Type',
    'Crosses',
    'Crosses Type',
    'Gauge',
    'Mains Gauge',
    'Crosses Gauge',
    'Mains Tension',
    'Crosses Tension',
    'Unit',
    'Played Hours',
    'Cost',
    'Strung At',
    'Notes',
  ];

  const rows = stringJobs.map((j) => {
    const names = stringNames(j);
    const gauges = resolveGauges(j);
    const gaugeText = formatGauge(j);
    const hours = +(Math.max(0, j.playedMinutes) / 60).toFixed(2);
    return [
      j.strungAt,
      j.endedAt ?? '',
      j.status,
      j.status === 'active' ? '' : endLabel(j),
      racquetMap.get(j.racquetId) ?? '',
      j.setup,
      names.mains,
      j.mainsType,
      j.setup === 'hybrid' ? names.crosses : '',
      j.setup === 'hybrid' ? j.crossesType : '',
      gaugeText === '–' ? '' : gaugeText,
      gauges.main,
      j.setup === 'hybrid' ? gauges.cross : '',
      j.tensionMain ?? '',
      j.tensionCross ?? '',
      j.unit,
      hours,
      j.cost ?? '',
      j.stringer ?? '',
      j.notes ?? '',
    ];
  });

  return toCsv(headers, rows);
}

export function buildSessionsCsv(
  racquets: Racquet[],
  stringJobs: StringJob[],
  sessions: Session[],
): string {
  const racquetMap = new Map(racquets.map((r) => [r.id, racquetTitle(r)]));
  const jobMap = new Map(
    stringJobs.map((j) => {
      const names = stringNames(j);
      return [j.id, j.setup === 'hybrid' ? `${names.mains} / ${names.crosses}` : names.mains];
    }),
  );

  const headers = ['Date', 'Racquet', 'String', 'Hours', 'Remark'];
  const rows = sessions.map((s) => {
    const hours = +(Math.max(0, s.minutes) / 60).toFixed(2);
    const remark = s.remark || (s.kind === 'match' ? 'Match' : s.kind === 'practice' ? 'Practice' : '');
    return [
      s.playedAt,
      racquetMap.get(s.racquetId) ?? '',
      jobMap.get(s.stringJobId) ?? '',
      hours,
      remark,
    ];
  });

  return toCsv(headers, rows);
}

export function exportStamp(now: Date = new Date()): string {
  return toDateStr(now);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
