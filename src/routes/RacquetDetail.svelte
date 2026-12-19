<script lang="ts">
  import JobStatus from '../lib/JobStatus.svelte';
  import StringHistory from '../lib/StringHistory.svelte';
  import { racquetNickname, racquetTitle, stringNames } from '../lib/catalog';
  import {
    clock,
    deleteSession,
    deleteStringJob,
    limits,
    racquets,
    restoreSession,
    say,
    sessions,
    stringJobs,
    updateSession,
  } from '../lib/db';
  import { costPerHour, evaluate, fmtHours, formatGauge, formatShortDate, formatTension, toDateStr } from '../lib/restring';
  import { back } from '../lib/router';
  import type { Session, StringJob } from '../lib/types';

  let { id }: { id: string } = $props();

  const racquet = $derived($racquets.find((r) => r.id === id));
  const jobs = $derived($stringJobs.filter((j) => j.racquetId === id));
  const active = $derived(jobs.find((j) => j.id === racquet?.activeStringJobId && j.status === 'active'));
  const history = $derived(jobs.filter((j) => j.id !== active?.id));
  const ev = $derived(active ? evaluate(active, $sessions, $limits, $clock) : null);
  const activeSessions = $derived($sessions.filter((s) => s.stringJobId === active?.id));
  const names = $derived(active ? stringNames(active) : null);
  const activeCostPerHr = $derived(active ? costPerHour(active.cost, active.playedMinutes) : null);
  const lifetimeMinutes = $derived(jobs.reduce((sum, j) => sum + j.playedMinutes, 0));

  const remarkOf = (s: Session) => s.remark || (s.kind === 'match' ? 'Match' : s.kind === 'practice' ? 'Practice' : '');

  const today = $derived(toDateStr($clock));
  let editing = $state<Session | null>(null);
  let eDate = $state('');
  let eHours = $state<number | null>(null);
  let eRemark = $state('');

  const editMinDate = $derived(
    editing && active && editing.playedAt >= active.strungAt ? active.strungAt : undefined,
  );

  function startEdit(s: Session) {
    editing = s;
    eDate = s.playedAt;
    eHours = +(s.minutes / 60).toFixed(2);
    eRemark = s.remark ?? '';
  }

  function saveEdit(e: Event) {
    e.preventDefault();
    if (!editing || !eHours || eHours <= 0) return;
    updateSession(editing, { playedAt: eDate, minutes: Math.round(eHours * 60), remark: eRemark.trim() });
    editing = null;
    say('Session updated');
  }

  function remove(s: Session) {
    if (editing?.id === s.id) editing = null;
    deleteSession(s);
    say(`Deleted ${fmtHours(s.minutes)} session`, {
      label: 'Undo',
      run: () => {
        restoreSession(s);
        say('Session restored');
      },
    });
  }

  function removeJob(j: StringJob) {
    if (confirm('Delete this string and its playtime entries? This cannot be undone.')) {
      deleteStringJob(j);
      say('String deleted');
    }
  }
</script>

<main class="page with-nav has-banner">
  <header class="banner">
    <div class="row between" style="margin-bottom:0.85rem">
      <button type="button" class="banner-btn" onclick={() => back('/')} aria-label="Back">‹ Home</button>
      {#if racquet}
        <a class="banner-btn" href="#/racquet/{id}/edit">Edit</a>
      {/if}
    </div>

    {#if racquet}
      <p class="eyebrow">{racquet.brand || 'Racquet'}</p>
      <h1>{racquet.brand && racquet.model ? racquet.model : racquetTitle(racquet)}</h1>
      {#if racquetNickname(racquet)}
        <p class="muted" style="margin-top:0.2rem">{racquetNickname(racquet)}</p>
      {/if}
      <div class="banner-strip">
        <span class="banner-stat">
          <span class="dot {ev ? ev.status : 'muted'}"></span>
          <strong>{active ? 'Strung' : 'Unstrung'}</strong>
        </span>
        <span class="banner-stat"><strong>{fmtHours(lifetimeMinutes)}</strong> lifetime</span>
        <span class="banner-stat"><strong>{jobs.length}</strong> string{jobs.length === 1 ? '' : 's'}</span>
      </div>
    {/if}
  </header>

  {#if !racquet}
    <div class="card">
      <p class="muted">Racquet not found.</p>
    </div>
  {:else}
    {#if active && ev && names}
      <section class="card">
        <JobStatus job={active} {ev} showTips />
        <div class="row" style="margin-top:1rem">
          <a class="btn primary grow" href="#/racquet/{id}/playtime">+ Log play</a>
          <a class="btn grow" href="#/racquet/{id}/cut">Cut string</a>
        </div>
        <a class="btn subtle sm block" style="margin-top:0.55rem" href="#/racquet/{id}/string/{active.id}">
          Edit string details
        </a>
      </section>

      <div class="spec-grid">
        {#if active.setup === 'hybrid'}
          <div class="spec-cell"><div class="spec-k">Mains</div><div class="spec-v">{names.mains}</div></div>
          <div class="spec-cell"><div class="spec-k">Crosses</div><div class="spec-v">{names.crosses}</div></div>
        {:else}
          <div class="spec-cell full"><div class="spec-k">Active string</div><div class="spec-v">{names.mains}</div></div>
        {/if}
        <div class="spec-cell"><div class="spec-k">Tension (M / X)</div><div class="spec-v mono">{formatTension(active)}</div></div>
        <div class="spec-cell"><div class="spec-k">{active.setup === 'hybrid' ? 'Gauge (M / X)' : 'Gauge'}</div><div class="spec-v mono">{formatGauge(active)}</div></div>
        <div class="spec-cell"><div class="spec-k">Total played</div><div class="spec-v mono">{fmtHours(active.playedMinutes)}</div></div>
        <div class="spec-cell"><div class="spec-k">Weekly pace</div><div class="spec-v mono">{ev.weeklyHours.toFixed(1)} h / wk</div></div>
        <div class="spec-cell"><div class="spec-k">Strung date</div><div class="spec-v mono">{formatShortDate(active.strungAt)}</div></div>
        {#if active.stringer}
          <div class="spec-cell"><div class="spec-k">Strung at</div><div class="spec-v">{active.stringer}</div></div>
        {/if}
        <div class="spec-cell">
          <div class="spec-k">Cost</div>
          <div class="spec-v mono">
            {#if active.cost !== null}
              {active.cost}{#if activeCostPerHr !== null}<span class="muted" style="font-size:0.76rem"> ({activeCostPerHr.toFixed(2)}/h)</span>{/if}
            {:else}
              –
            {/if}
          </div>
        </div>
        {#if active.notes}
          <div class="spec-cell full">
            <div class="spec-k">Notes</div>
            <div class="spec-v" style="font-weight:500">{active.notes}</div>
          </div>
        {/if}
      </div>

      <div class="section-head">
        <h2>Playtime log</h2>
        <span class="section-meta">{activeSessions.length} session{activeSessions.length === 1 ? '' : 's'} · {fmtHours(active.playedMinutes)}</span>
      </div>

      <section class="log-list">
        {#each activeSessions as s (s.id)}
          <div class="log-item">
            {#if editing?.id === s.id}
              <form onsubmit={saveEdit}>
                <div class="row">
                  <label class="grow">Date<input type="date" bind:value={eDate} min={editMinDate} max={today} required /></label>
                  <label class="grow">Hours<input type="number" inputmode="decimal" min="0.25" step="0.25" bind:value={eHours} required /></label>
                </div>
                <label>Remark<input bind:value={eRemark} maxlength="80" /></label>
                <div class="row" style="margin-top:0.8rem">
                  <button class="primary sm grow">Save</button>
                  <button type="button" class="sm grow" onclick={() => (editing = null)}>Cancel</button>
                </div>
              </form>
            {:else}
              <div class="row between">
                <div class="grow">
                  <span class="log-hrs">{fmtHours(s.minutes)}</span>
                  <span class="log-date"> · {formatShortDate(s.playedAt)}</span>
                  {#if remarkOf(s)}
                    <div class="muted" style="font-size:0.84rem;margin-top:0.15rem">{remarkOf(s)}</div>
                  {/if}
                </div>
                <div class="row" style="gap:0.2rem">
                  <button type="button" class="link" onclick={() => startEdit(s)}>Edit</button>
                  <button type="button" class="link" style="color:var(--danger)" onclick={() => remove(s)}>Del</button>
                </div>
              </div>
            {/if}
          </div>
        {:else}
          <div class="log-item">
            <p class="muted">No playtime logged on this string yet.</p>
          </div>
        {/each}
      </section>
    {:else}
      <section class="card">
        <p class="eyebrow-label">Status</p>
        <h3 style="margin-top:0.2rem">Unstrung</h3>
        <p class="muted" style="margin-top:0.3rem">
          Install a new string setup below, or reuse any previous setup from your string history.
        </p>
        <a class="btn primary block" style="margin-top:1rem" href="#/racquet/{id}/string">Install string</a>
      </section>
    {/if}

    {#if history.length}
      <StringHistory
        racquetId={id}
        jobs={history}
        sessions={$sessions}
        limits={$limits}
        {lifetimeMinutes}
        hasActive={Boolean(active)}
        onDelete={removeJob}
      />
    {/if}
  {/if}
</main>
