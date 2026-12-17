<script lang="ts">
  import Ring from '../lib/Ring.svelte';
  import { racquetNickname, racquetTitle, stringNames } from '../lib/catalog';
  import { clock, limits, profile, racquets, sessions, stringJobs } from '../lib/db';
  import {
    compareByUrgency,
    evaluate,
    fmtHours,
    formatGauge,
    formatRelativeDay,
    formatTension,
    jobLabel,
    weeklyMinutesAll,
  } from '../lib/restring';

  type StatusFilter = 'all' | 'good' | 'soon' | 'now' | 'unstrung';
  type HomeSort = 'default' | 'urgency';

  const SORT_KEY = 'restring:homeSort';
  function loadSort(): HomeSort {
    try {
      return localStorage.getItem(SORT_KEY) === 'urgency' ? 'urgency' : 'default';
    } catch {
      return 'default';
    }
  }

  let statusFilter = $state<StatusFilter>('all');
  let sortMode = $state<HomeSort>(loadSort());

  function setSort(mode: HomeSort) {
    sortMode = mode;
    try {
      localStorage.setItem(SORT_KEY, mode);
    } catch {
      // Ignore storage errors.
    }
  }

  function toggleFilter(next: Exclude<StatusFilter, 'all'>) {
    statusFilter = statusFilter === next ? 'all' : next;
  }

  const cards = $derived(
    $racquets.map((r) => {
      const job = $stringJobs.find((j) => j.id === r.activeStringJobId && j.status === 'active') ?? null;
      const lastSession = job ? $sessions.find((s) => s.stringJobId === job.id) ?? null : null;
      return {
        r,
        job,
        names: job ? stringNames(job) : null,
        ev: job ? evaluate(job, $sessions, $limits, $clock) : null,
        lastPlayed: lastSession ? formatRelativeDay(lastSession.playedAt, $clock) : null,
      };
    }),
  );

  const readyCount = $derived(cards.filter((c) => c.ev?.status === 'good').length);
  const soonCount = $derived(cards.filter((c) => c.ev?.status === 'soon').length);
  const nowCount = $derived(cards.filter((c) => c.ev?.status === 'now').length);
  const unstrungCount = $derived(cards.filter((c) => !c.job).length);
  const canFilter = $derived(
    [readyCount, soonCount, nowCount, unstrungCount].filter((n) => n > 0).length > 1,
  );
  const weekMins = $derived(weeklyMinutesAll($sessions, $clock));
  const first = $derived($profile?.name?.split(' ')[0] ?? '');

  // Reset filter if the active bucket disappears after edits/deletes.
  $effect(() => {
    if (statusFilter === 'good' && readyCount === 0) statusFilter = 'all';
    else if (statusFilter === 'soon' && soonCount === 0) statusFilter = 'all';
    else if (statusFilter === 'now' && nowCount === 0) statusFilter = 'all';
    else if (statusFilter === 'unstrung' && unstrungCount === 0) statusFilter = 'all';
  });

  const visibleCards = $derived.by(() => {
    const filtered = cards.filter((c) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'unstrung') return !c.job;
      return c.ev?.status === statusFilter;
    });
    if (sortMode === 'urgency') {
      return [...filtered].sort((a, b) => compareByUrgency(a.ev, b.ev));
    }
    return filtered;
  });

  const left = (days: number, status: string) =>
    status === 'now' ? 'Restring now' : days === 0 ? 'Restring today' : `~${days}d left`;
</script>

<main class="page with-nav has-banner">
  <header class="banner">
    <div class="row between start">
      <div class="grow">
        <p class="eyebrow">Home</p>
        <h1>{first ? `Hi, ${first}` : 'My Racquets'}</h1>
      </div>
      <a class="banner-btn optic" href="#/racquet/new">+ Racquet</a>
    </div>

    <div class="banner-strip">
      {#if cards.length === 0}
        <span class="banner-stat">Add a racquet to start tracking string life.</span>
      {:else if canFilter}
        {#if readyCount > 0}
          <button
            type="button"
            class="banner-pill"
            class:on={statusFilter === 'good'}
            onclick={() => toggleFilter('good')}
          >
            <span class="dot good"></span><strong>{readyCount}</strong> ready
          </button>
        {/if}
        {#if soonCount > 0}
          <button
            type="button"
            class="banner-pill"
            class:on={statusFilter === 'soon'}
            onclick={() => toggleFilter('soon')}
          >
            <span class="dot soon"></span><strong>{soonCount}</strong> soon
          </button>
        {/if}
        {#if nowCount > 0}
          <button
            type="button"
            class="banner-pill"
            class:on={statusFilter === 'now'}
            onclick={() => toggleFilter('now')}
          >
            <span class="dot now"></span><strong>{nowCount}</strong> due
          </button>
        {/if}
        {#if unstrungCount > 0}
          <button
            type="button"
            class="banner-pill"
            class:on={statusFilter === 'unstrung'}
            onclick={() => toggleFilter('unstrung')}
          >
            <span class="dot muted"></span><strong>{unstrungCount}</strong> unstrung
          </button>
        {/if}
        {#if weekMins > 0}
          <span class="banner-stat" style="margin-left:auto">
            <strong>{fmtHours(weekMins)}</strong> last 7d
          </span>
        {/if}
      {:else}
        <span class="banner-stat"><span class="dot good"></span><strong>{readyCount}</strong> ready</span>
        {#if soonCount > 0}
          <span class="banner-stat"><span class="dot soon"></span><strong>{soonCount}</strong> soon</span>
        {/if}
        {#if nowCount > 0}
          <span class="banner-stat"><span class="dot now"></span><strong>{nowCount}</strong> due</span>
        {/if}
        {#if unstrungCount > 0}
          <span class="banner-stat"><span class="dot muted"></span><strong>{unstrungCount}</strong> unstrung</span>
        {/if}
        {#if weekMins > 0}
          <span class="banner-stat" style="margin-left:auto">
            <strong>{fmtHours(weekMins)}</strong> last 7d
          </span>
        {/if}
      {/if}
    </div>
  </header>

  {#if cards.length === 0}
    <section class="card">
      <p class="eyebrow-label">Get started</p>
      <h3 style="margin-top:0.25rem">Add your first racquet</h3>
      <p class="muted" style="margin-top:0.35rem">
        Pick your frame from the catalog, install your string setup, and log sessions to track wear and tension life.
      </p>
      <a class="btn primary block" style="margin-top:1rem" href="#/racquet/new">Add racquet</a>
    </section>
  {:else if cards.length > 1}
    <div class="home-toolbar">
      <span class="eyebrow-label">
        {#if statusFilter === 'all'}
          {cards.length} racquets
        {:else}
          Showing {visibleCards.length} of {cards.length}
          <button type="button" class="link" style="min-height:44px;padding:0 0.35rem" onclick={() => (statusFilter = 'all')}>
            Clear
          </button>
        {/if}
      </span>
      <div class="row" style="gap:0.35rem" role="group" aria-label="Sort racquets">
        <button
          type="button"
          class="pill-btn"
          class:on={sortMode === 'default'}
          onclick={() => setSort('default')}
        >
          My order
        </button>
        <button
          type="button"
          class="pill-btn"
          class:on={sortMode === 'urgency'}
          onclick={() => setSort('urgency')}
        >
          Urgency
        </button>
      </div>
    </div>
  {/if}

  {#each visibleCards as { r, job, names, ev, lastPlayed } (r.id)}
    <section class="bag-card {ev?.status ?? 'unstrung'}">
      <a class="bag-card-link" href="#/racquet/{r.id}">
        <div class="bag-card-top">
          <div class="grow">
            <div class="bag-brand">{r.brand || 'Racquet'}</div>
            <div class="bag-model">{r.brand && r.model ? r.model : racquetTitle(r)}</div>
            {#if racquetNickname(r)}
              <div class="bag-nick">{racquetNickname(r)}</div>
            {/if}
          </div>
          {#if job && ev}
            <span class="tag {ev.status}">
              <span class="dot {ev.status}"></span>{left(ev.daysLeft, ev.status)}
            </span>
          {:else}
            <span class="tag neutral">Unstrung</span>
          {/if}
        </div>

        {#if job && ev && names}
          <div class="bag-string-box">
            <Ring pct={ev.pct} status={ev.status} size={64} />
            <div class="grow">
              <div class="bag-string-name">
                {names.mains}{#if job.setup === 'hybrid'} / {names.crosses}{/if}
              </div>
              <div class="bag-spec-line">
                <span>{jobLabel(job)}</span>
                {#if job.tensionMain || job.tensionCross}
                  <span>· {formatTension(job)}</span>
                {/if}
                {#if formatGauge(job) !== '–'}
                  <span>· {formatGauge(job)}</span>
                {/if}
              </div>
              <div class="bag-spec-line" style="color:var(--ink-2)">
                <span>{ev.playedHours.toFixed(1)}/{ev.limit.hours} h</span>
                <span>· {ev.daysSince}/{ev.limit.days} d</span>
                {#if lastPlayed}
                  <span class="muted">· Played {lastPlayed}</span>
                {/if}
              </div>
            </div>
            <span class="muted mono" aria-hidden="true">→</span>
          </div>
        {:else}
          <div class="bag-string-box">
            <div class="grow muted" style="font-size:0.86rem">No active string installed. Tap to view history or install.</div>
            <span class="muted mono" aria-hidden="true">→</span>
          </div>
        {/if}
      </a>

      <div class="bag-actions" class:single={!job}>
        {#if job}
          <a class="btn primary sm" href="#/racquet/{r.id}/playtime">+ Log play</a>
          <a class="btn sm" class:danger={ev?.status === 'now'} href="#/racquet/{r.id}/cut">Cut string</a>
        {:else}
          <a class="btn primary sm" href="#/racquet/{r.id}/string">Install string</a>
        {/if}
      </div>
    </section>
  {/each}
</main>
