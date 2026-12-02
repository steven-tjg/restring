<script lang="ts">
  import { racquetTitle } from '../lib/catalog';
  import { logSession, racquets, say, stringJobs } from '../lib/db';
  import { fmtHours, toDateStr } from '../lib/restring';
  import { back, go } from '../lib/router';

  let { racquetId }: { racquetId: string } = $props();

  const racquet = $derived($racquets.find((r) => r.id === racquetId));
  const job = $derived($stringJobs.find((j) => j.id === racquet?.activeStringJobId && j.status === 'active'));

  const today = toDateStr(new Date());
  let playedAt = $state(today);
  let hours = $state<number | null>(1.5);
  let remark = $state('');
  const quick = [0.5, 1, 1.5, 2, 3];

  function save(e: Event) {
    e.preventDefault();
    if (!job || !hours || hours <= 0) return;
    logSession({
      stringJobId: job.id,
      racquetId,
      playedAt,
      minutes: Math.round(hours * 60),
      remark: remark.trim(),
    });
    say('Playtime logged');
    go(`/racquet/${racquetId}`, true);
  }
</script>

<main class="page">
  <div class="topbar">
    <button type="button" class="back-btn" onclick={() => back(`/racquet/${racquetId}`)}>‹ Back</button>
    <h1>Log playtime</h1>
  </div>

  {#if !racquet}
    <p class="muted">Racquet not found.</p>
  {:else if !job}
    <div class="card">
      <p>{racquetTitle(racquet)} has no active string yet. Install one before logging playtime.</p>
      <a class="btn primary block" style="margin-top:1rem" href="#/racquet/{racquetId}/string">Install string</a>
    </div>
  {:else}
    <div class="spec-grid">
      <div class="spec-cell">
        <div class="spec-k">Racquet</div>
        <div class="spec-v">{racquetTitle(racquet)}</div>
      </div>
      <div class="spec-cell">
        <div class="spec-k">Logged so far</div>
        <div class="spec-v mono">{fmtHours(job.playedMinutes)}</div>
      </div>
    </div>

    <form class="card" onsubmit={save}>
      <label>Session date<input type="date" bind:value={playedAt} max={today} required /></label>

      <div class="eyebrow-label" style="margin-top:0.95rem">Duration (hours)</div>
      <div class="chips" style="margin:0.45rem 0 0.55rem">
        {#each quick as q}
          <button type="button" class="chip" class:on={hours === q} onclick={() => (hours = q)}>{q} h</button>
        {/each}
      </div>
      <input type="number" inputmode="decimal" min="0.25" step="0.25" bind:value={hours} required />

      <label>
        Remark (optional)
        <input bind:value={remark} placeholder="e.g. Singles match, hard court" maxlength="80" />
      </label>

      <button class="primary block" style="margin-top:1.15rem">Log session</button>
    </form>
  {/if}
</main>
