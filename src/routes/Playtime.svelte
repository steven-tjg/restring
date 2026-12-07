<script lang="ts">
  import { racquetTitle } from '../lib/catalog';
  import { clock, limits, logSession, racquets, say, sessions, stringJobs } from '../lib/db';
  import { evaluate, fmtHours, shiftDateStr, toDateStr } from '../lib/restring';
  import { back, go } from '../lib/router';

  let { racquetId }: { racquetId: string } = $props();

  const racquet = $derived($racquets.find((r) => r.id === racquetId));
  const job = $derived($stringJobs.find((j) => j.id === racquet?.activeStringJobId && j.status === 'active'));

  const today = $derived(toDateStr($clock));
  const yesterday = $derived(shiftDateStr(today, -1));
  let playedAt = $state(toDateStr(new Date()));
  let hours = $state<number | null>(1.5);
  let remark = $state('');

  const quick = [0.5, 1, 1.5, 2, 3];
  const quickRemarks = ['Singles', 'Doubles', 'Practice', 'Drills', 'Match'];

  const canUseYesterday = $derived(!job || yesterday >= job.strungAt);
  const addMinutes = $derived(hours && hours > 0 ? Math.round(hours * 60) : 0);
  const beforeEv = $derived(job ? evaluate(job, $sessions, $limits, $clock) : null);
  const afterEv = $derived(
    job && addMinutes > 0
      ? evaluate({ ...job, playedMinutes: job.playedMinutes + addMinutes }, $sessions, $limits, $clock)
      : null,
  );
  const previewPct = $derived(afterEv ? Math.round(afterEv.pct * 100) : 0);
  const previewBar = $derived(afterEv ? Math.min(100, Math.max(0, afterEv.pct * 100)) : 0);
  const previewTag = $derived(
    afterEv?.status === 'now' ? 'Restring now' : afterEv?.status === 'soon' ? 'Restring soon' : 'Good',
  );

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
    if (afterEv?.status === 'now' && beforeEv?.status !== 'now') {
      say('Playtime logged · Time to restring!');
    } else if (afterEv?.status === 'soon' && beforeEv?.status === 'good') {
      say('Playtime logged · Restring soon');
    } else {
      say('Playtime logged');
    }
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
      <div class="eyebrow-label">Session date</div>
      <div class="chips" style="margin:0.45rem 0 0.55rem">
        <button type="button" class="chip" class:on={playedAt === today} onclick={() => (playedAt = today)}>
          Today
        </button>
        <button
          type="button"
          class="chip"
          class:on={playedAt === yesterday}
          disabled={!canUseYesterday}
          onclick={() => (playedAt = yesterday)}
        >
          Yesterday
        </button>
      </div>
      <input
        type="date"
        aria-label="Session date"
        bind:value={playedAt}
        min={job.strungAt}
        max={today}
        required
      />

      <div class="eyebrow-label" style="margin-top:0.95rem">Duration (hours)</div>
      <div class="chips" style="margin:0.45rem 0 0.55rem">
        {#each quick as q (q)}
          <button type="button" class="chip" class:on={hours === q} onclick={() => (hours = q)}>{q} h</button>
        {/each}
      </div>
      <input
        type="number"
        aria-label="Duration in hours"
        inputmode="decimal"
        min="0.25"
        step="0.25"
        bind:value={hours}
        required
      />

      {#if afterEv}
        <div class="preview-box {afterEv.status}">
          <div class="row between" style="gap:0.5rem">
            <span class="preview-hours mono">
              {fmtHours(job.playedMinutes)} → <strong>{fmtHours(job.playedMinutes + addMinutes)}</strong>
              <span class="muted"> / {afterEv.limit.hours} h</span>
            </span>
            <span class="tag {afterEv.status}">
              <span class="dot {afterEv.status}"></span>{previewTag} ({previewPct}%)
            </span>
          </div>
          <div class="bar-track" style="margin-top:0.45rem">
            <div class="bar-fill {afterEv.status}" style="width:{previewBar}%"></div>
          </div>
        </div>
      {/if}

      <div class="eyebrow-label" style="margin-top:0.95rem">Remark (optional)</div>
      <div class="chips" style="margin:0.45rem 0 0.55rem">
        {#each quickRemarks as q (q)}
          <button
            type="button"
            class="chip"
            class:on={remark === q}
            onclick={() => (remark = remark === q ? '' : q)}
          >
            {q}
          </button>
        {/each}
      </div>
      <input
        aria-label="Remark"
        bind:value={remark}
        placeholder="e.g. Singles match, hard court"
        maxlength="80"
      />

      <button class="primary block" style="margin-top:1.15rem">Log session</button>
    </form>
  {/if}
</main>
