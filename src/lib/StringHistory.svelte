<script lang="ts">
  import { stringNames } from './catalog';
  import {
    computeHistoryStats,
    endLabel,
    evaluateHistoryJob,
    fmtHours,
    formatGauge,
    formatShortDate,
    formatTension,
    jobLabel,
    statusFor,
  } from './restring';
  import { typeShort } from './stringTypes';
  import type { Limits, Session, StringJob } from './types';

  let {
    racquetId,
    jobs,
    sessions,
    limits,
    lifetimeMinutes,
    hasActive,
    onDelete,
  }: {
    racquetId: string;
    jobs: StringJob[];
    sessions: Session[];
    limits: Limits;
    lifetimeMinutes: number;
    hasActive: boolean;
    onDelete: (job: StringJob) => void;
  } = $props();

  type FilterKey = 'all' | `type:${string}` | `reason:${string}`;
  type SortKey = 'newest' | 'hours' | 'days';

  let activeFilter = $state<FilterKey>('all');
  let sortBy = $state<SortKey>('newest');
  let openIds = $state<Record<string, boolean>>({});

  const stats = $derived(computeHistoryStats(jobs));

  const filterOptions = $derived.by(() => {
    const opts: Array<{ key: FilterKey; label: string }> = [{ key: 'all', label: `All (${jobs.length})` }];
    const typeCounts = new Map<string, { label: string; count: number }>();
    const reasonCounts = new Map<string, number>();

    for (const j of jobs) {
      const tKey = j.setup === 'hybrid' ? 'hybrid' : j.mainsType;
      const tLabel = j.setup === 'hybrid' ? 'Hybrid' : typeShort(j.mainsType);
      const prev = typeCounts.get(tKey);
      typeCounts.set(tKey, { label: tLabel, count: (prev?.count ?? 0) + 1 });

      const rLabel = endLabel(j);
      reasonCounts.set(rLabel, (reasonCounts.get(rLabel) ?? 0) + 1);
    }

    if (typeCounts.size > 1) {
      for (const [k, v] of typeCounts) {
        opts.push({ key: `type:${k}`, label: `${v.label} (${v.count})` });
      }
    }
    if (reasonCounts.size > 1) {
      for (const [label, count] of reasonCounts) {
        opts.push({ key: `reason:${label}`, label: `${label} (${count})` });
      }
    }
    return opts;
  });

  // Reset filter if current option no longer exists after deletion.
  $effect(() => {
    if (activeFilter !== 'all' && !filterOptions.some((o) => o.key === activeFilter)) {
      activeFilter = 'all';
    }
  });

  const filtered = $derived.by(() => {
    const rows = jobs
      .map((job) => ({
        job,
        names: stringNames(job),
        summary: evaluateHistoryJob(job, limits),
      }))
      .filter(({ job, summary }) => {
        if (activeFilter === 'all') return true;
        if (activeFilter.startsWith('type:')) {
          const want = activeFilter.slice(5);
          return want === 'hybrid' ? job.setup === 'hybrid' : job.setup === 'full' && job.mainsType === want;
        }
        if (activeFilter.startsWith('reason:')) {
          return summary.reasonLabel === activeFilter.slice(7);
        }
        return true;
      });

    if (sortBy === 'hours') {
      return [...rows].sort((a, b) => b.summary.playedHours - a.summary.playedHours);
    }
    if (sortBy === 'days') {
      return [...rows].sort((a, b) => (b.summary.usedDays ?? -1) - (a.summary.usedDays ?? -1));
    }
    return rows;
  });

  const sessionsOf = (jobId: string) => sessions.filter((s) => s.stringJobId === jobId);
  const remarkOf = (s: Session) => s.remark || (s.kind === 'match' ? 'Match' : s.kind === 'practice' ? 'Practice' : '');

  function toggle(id: string) {
    openIds = { ...openIds, [id]: !openIds[id] };
  }

  function reuseHref(jobId: string): string {
    const encoded = encodeURIComponent(jobId);
    return hasActive ? `#/racquet/${racquetId}/cut?nextCopy=${encoded}` : `#/racquet/${racquetId}/string?copy=${encoded}`;
  }
</script>

<div class="section-head">
  <h2>String history</h2>
  <span class="section-meta">{jobs.length} past · {fmtHours(lifetimeMinutes)} lifetime</span>
</div>

<div class="hist-stats">
  <div class="hist-stat">
    <div class="hist-stat-k">Past jobs</div>
    <div class="hist-stat-v">{stats.count}</div>
  </div>
  <div class="hist-stat">
    <div class="hist-stat-k">Avg life</div>
    <div class="hist-stat-v">
      {#if stats.avgHours !== null}
        {stats.avgHours.toFixed(1)}h{#if stats.avgDays !== null}<span class="muted" style="font-size:0.74rem"> / {Math.round(stats.avgDays)}d</span>{/if}
      {:else}
        –
      {/if}
    </div>
  </div>
  <div class="hist-stat">
    <div class="hist-stat-k">Lifetime</div>
    <div class="hist-stat-v">{fmtHours(lifetimeMinutes)}</div>
  </div>
  <div class="hist-stat">
    <div class="hist-stat-k">Avg cost/h</div>
    <div class="hist-stat-v">{stats.avgCostPerHour !== null ? stats.avgCostPerHour.toFixed(2) : '–'}</div>
    {#if stats.totalCost !== null}
      <div class="hist-stat-sub">{+stats.totalCost.toFixed(2)} total</div>
    {/if}
  </div>
</div>

{#if jobs.length > 1}
  <div class="hist-toolbar">
    {#if filterOptions.length > 1}
      <div class="filter-rail" role="group" aria-label="Filter string history">
        {#each filterOptions as opt (opt.key)}
          <button
            type="button"
            class="pill-btn"
            class:on={activeFilter === opt.key}
            onclick={() => (activeFilter = opt.key)}
          >
            {opt.label}
          </button>
        {/each}
      </div>
    {/if}
    <div class="row between" style="gap:0.5rem">
      <span class="eyebrow-label">Sort order</span>
      <div class="row" style="gap:0.35rem">
        <button type="button" class="pill-btn" class:on={sortBy === 'newest'} onclick={() => (sortBy = 'newest')}>
          Newest
        </button>
        <button type="button" class="pill-btn" class:on={sortBy === 'hours'} onclick={() => (sortBy = 'hours')}>
          Most hrs
        </button>
        <button type="button" class="pill-btn" class:on={sortBy === 'days'} onclick={() => (sortBy = 'days')}>
          Most days
        </button>
      </div>
    </div>
  </div>
{/if}

<div class="timeline">
  {#each filtered as { job, names, summary } (job.id)}
    {@const isOpen = !!openIds[job.id]}
    {@const entries = sessionsOf(job.id)}
    {@const hPct = Math.min(100, Math.max(0, summary.hoursPct * 100))}
    {@const dPct = summary.daysPct !== null ? Math.min(100, Math.max(0, summary.daysPct * 100)) : 0}
    {@const hStatus = statusFor(summary.hoursPct)}
    {@const dStatus = summary.daysPct !== null ? statusFor(summary.daysPct) : 'good'}

    <article class="tl-item {summary.reasonTone}" class:open={isOpen}>
      <span class="tl-node" aria-hidden="true"></span>
      <button
        type="button"
        class="tl-head"
        aria-expanded={isOpen}
        onclick={() => toggle(job.id)}
      >
        <div class="tl-date-row">
          <span class="tl-dates">
            {formatShortDate(job.strungAt)} → {job.endedAt ? formatShortDate(job.endedAt) : '—'}
            {#if summary.usedDays !== null} · {summary.usedDays}d{/if}
          </span>
          <span class="tag {summary.reasonTone}">{summary.reasonLabel}</span>
        </div>

        <div class="tl-title-row">
          <div class="grow">
            {#if job.setup === 'hybrid'}
              <div class="tl-string">M: {names.mains || 'Unknown'}</div>
              <div class="tl-hybrid-sub">X: {names.crosses || 'Unknown'}</div>
            {:else}
              <div class="tl-string">{names.mains || jobLabel(job)}</div>
            {/if}
          </div>
          <svg
            class="tl-chevron"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>

        <div class="tl-specs">
          <span class="spec-pill">{jobLabel(job)}</span>
          {#if job.tensionMain || job.tensionCross}
            <span class="spec-pill">{formatTension(job)}</span>
          {/if}
          {#if formatGauge(job) !== '–'}
            <span class="spec-pill">{formatGauge(job)}</span>
          {/if}
          {#if job.stringer}
            <span class="spec-pill">{job.stringer}</span>
          {/if}
          {#if summary.paceWeekly !== null}
            <span class="spec-pill">{summary.paceWeekly.toFixed(1)} h/wk</span>
          {/if}
          {#if summary.costPerHr !== null}
            <span class="spec-pill">{summary.costPerHr.toFixed(2)}/h</span>
          {/if}
        </div>

        <div class="wear-bars">
          <div class="wear-metric">
            <div class="wear-row">
              <span class="wear-k">Hours</span>
              <span class="wear-v">{fmtHours(job.playedMinutes)} / {summary.limit.hours} h</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill {hStatus}" style="width:{hPct}%"></div>
            </div>
          </div>
          <div class="wear-metric">
            <div class="wear-row">
              <span class="wear-k">Days</span>
              <span class="wear-v">
                {#if summary.usedDays !== null}
                  {summary.usedDays} / {summary.limit.days} d
                {:else}
                  – / {summary.limit.days} d
                {/if}
              </span>
            </div>
            <div class="bar-track">
              <div class="bar-fill {summary.daysPct !== null ? dStatus : 'neutral'}" style="width:{dPct}%"></div>
            </div>
          </div>
        </div>
      </button>

      {#if isOpen}
        <div class="tl-body">
          <div class="spec-grid" style="margin-top:0.8rem;margin-bottom:0">
            <div class="spec-cell">
              <div class="spec-k">Tension (M / X)</div>
              <div class="spec-v mono">{formatTension(job)}</div>
            </div>
            <div class="spec-cell">
              <div class="spec-k">{job.setup === 'hybrid' ? 'Gauge (M / X)' : 'Gauge'}</div>
              <div class="spec-v mono">{formatGauge(job)}</div>
            </div>
            <div class="spec-cell">
              <div class="spec-k">Strung</div>
              <div class="spec-v mono">{formatShortDate(job.strungAt)}</div>
            </div>
            <div class="spec-cell">
              <div class="spec-k">Cut</div>
              <div class="spec-v mono">{job.endedAt ? formatShortDate(job.endedAt) : '–'}</div>
            </div>
            {#if job.stringer}
              <div class="spec-cell">
                <div class="spec-k">Strung at</div>
                <div class="spec-v">{job.stringer}</div>
              </div>
            {/if}
            {#if job.cost}
              <div class="spec-cell">
                <div class="spec-k">Cost</div>
                <div class="spec-v mono">{job.cost}</div>
              </div>
              <div class="spec-cell">
                <div class="spec-k">Cost / hour</div>
                <div class="spec-v mono">
                  {summary.costPerHr !== null ? summary.costPerHr.toFixed(2) : '–'}
                </div>
              </div>
            {/if}
            {#if job.notes}
              <div class="spec-cell full">
                <div class="spec-k">Notes</div>
                <div class="spec-v" style="font-weight:500">{job.notes}</div>
              </div>
            {/if}
          </div>

          <div class="tl-subhead">Playtime log ({entries.length})</div>
          {#if entries.length}
            <div class="tl-sessions">
              {#each entries as s (s.id)}
                <div class="tl-session">
                  <div class="grow">
                    <span class="log-hrs">{fmtHours(s.minutes)}</span>
                    {#if remarkOf(s)}
                      <div class="muted" style="font-size:0.8rem">{remarkOf(s)}</div>
                    {/if}
                  </div>
                  <span class="log-date">{formatShortDate(s.playedAt)}</span>
                </div>
              {/each}
            </div>
          {:else}
            <p class="muted" style="font-size:0.82rem">No playtime entries were recorded on this string.</p>
          {/if}

          <div class="tl-actions">
            <a class="btn primary sm grow" href={reuseHref(job.id)}>
              {hasActive ? 'Cut & reuse setup' : 'Reuse this setup'}
            </a>
            <a class="btn sm" href="#/racquet/{racquetId}/string/{job.id}">Edit</a>
            <button type="button" class="btn danger sm" onclick={() => onDelete(job)}>Delete</button>
          </div>
        </div>
      {/if}
    </article>
  {/each}
</div>
