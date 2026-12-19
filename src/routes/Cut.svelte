<script lang="ts">
  import { racquetTitle, stringNames } from '../lib/catalog';
  import { cutStringJob, racquets, say, stringJobs } from '../lib/db';
  import { CUT_REASONS, daysBetweenDates, fmtHours, formatGauge, formatShortDate, formatTension, jobLabel, toDateStr } from '../lib/restring';
  import { back, go } from '../lib/router';
  import type { CutReason } from '../lib/types';

  let {
    racquetId,
    nextCopy = undefined,
    nextPrefill = undefined,
  }: { racquetId: string; nextCopy?: string; nextPrefill?: string } = $props();

  const hasNextSetup = $derived(Boolean(nextCopy || nextPrefill));

  const racquet = $derived($racquets.find((r) => r.id === racquetId));
  const job = $derived($stringJobs.find((j) => j.id === racquet?.activeStringJobId && j.status === 'active'));
  const names = $derived(job ? stringNames(job) : null);

  const today = toDateStr(new Date());
  let endedAt = $state(today);
  let reason = $state<CutReason | null>(null);

  const days = $derived(job ? Math.max(0, daysBetweenDates(job.strungAt, endedAt)) : 0);

  function save(e: Event) {
    e.preventDefault();
    if (!job || !reason) return;
    cutStringJob(job, endedAt, reason);
    if (nextCopy) {
      say('String cut. Next setup prefilled.');
      go(`/racquet/${racquetId}/string?copy=${encodeURIComponent(nextCopy)}`, true);
    } else if (nextPrefill) {
      say('String cut. Next setup prefilled.');
      go(`/racquet/${racquetId}/string?prefill=${encodeURIComponent(nextPrefill)}`, true);
    } else {
      say('String archived to history.');
      go(`/racquet/${racquetId}`, true);
    }
  }
</script>

<main class="page">
  <div class="topbar">
    <button type="button" class="back-btn" onclick={() => back(`/racquet/${racquetId}`)}>‹ Back</button>
    <h1>Cut string</h1>
  </div>

  {#if !racquet}
    <p class="muted">Racquet not found.</p>
  {:else if !job || !names}
    <div class="card">
      <p>{racquetTitle(racquet)} has no active string to cut.</p>
      <a class="btn primary block" style="margin-top:1rem" href="#/racquet/{racquetId}/string">Install string</a>
    </div>
  {:else}
    <section class="card" style="padding-bottom:0.85rem">
      <p class="eyebrow-label">{racquetTitle(racquet)}</p>
      <h3 style="margin-top:0.2rem">
        {names.mains}{#if job.setup === 'hybrid'} / {names.crosses}{/if}
      </h3>
      <p class="muted mono" style="font-size:0.78rem;margin-top:0.2rem">
        {jobLabel(job)} · {formatTension(job)}{#if formatGauge(job) !== '–'} · {formatGauge(job)}{/if}
      </p>
    </section>

    <div class="spec-grid">
      <div class="spec-cell"><div class="spec-k">Strung</div><div class="spec-v mono">{formatShortDate(job.strungAt)}</div></div>
      <div class="spec-cell"><div class="spec-k">Days in use</div><div class="spec-v mono">{days} d</div></div>
      <div class="spec-cell full"><div class="spec-k">Total played</div><div class="spec-v mono">{fmtHours(job.playedMinutes)}</div></div>
    </div>

    <form class="card" onsubmit={save}>
      <label>Cut date<input type="date" bind:value={endedAt} min={job.strungAt} max={today} required /></label>

      <div class="eyebrow-label" style="margin-top:0.95rem">Reason for cutting</div>
      <div class="chips" style="margin-top:0.45rem">
        {#each CUT_REASONS as r (r.value)}
          <button type="button" class="chip" class:on={reason === r.value} onclick={() => (reason = r.value)}>
            {r.label}
          </button>
        {/each}
      </div>

      <p class="muted" style="margin-top:0.95rem;font-size:0.84rem">
        {#if hasNextSetup}
          Archives this string to history and opens the new string form with your chosen setup prefilled.
        {:else}
          Moves this string to history with its playtime and dates. The racquet becomes unstrung until you install a new string.
        {/if}
      </p>
      <button class="primary block" style="margin-top:1rem" disabled={!reason}>
        {hasNextSetup ? 'Cut & continue to setup' : 'Cut string'}
      </button>
    </form>
  {/if}
</main>
