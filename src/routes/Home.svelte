<script lang="ts">
  import Ring from '../lib/Ring.svelte';
  import { racquetNickname, racquetTitle, stringNames } from '../lib/catalog';
  import { limits, profile, racquets, sessions, stringJobs } from '../lib/db';
  import { evaluate, formatTension, jobLabel } from '../lib/restring';

  const cards = $derived(
    $racquets.map((r) => {
      const job = $stringJobs.find((j) => j.id === r.activeStringJobId && j.status === 'active') ?? null;
      return {
        r,
        job,
        names: job ? stringNames(job) : null,
        ev: job ? evaluate(job, $sessions, $limits) : null,
      };
    }),
  );

  const readyCount = $derived(cards.filter((c) => c.ev?.status === 'good').length);
  const soonCount = $derived(cards.filter((c) => c.ev?.status === 'soon').length);
  const nowCount = $derived(cards.filter((c) => c.ev?.status === 'now').length);
  const unstrungCount = $derived(cards.filter((c) => !c.job).length);
  const first = $derived($profile?.name?.split(' ')[0] ?? '');

  const left = (days: number, status: string) =>
    status === 'now' ? 'Restring now' : days === 0 ? 'Restring today' : `~${days}d left`;
</script>

<main class="page with-nav has-banner">
  <header class="banner">
    <div class="row between start">
      <div class="grow">
        <p class="eyebrow">Racquet Bag</p>
        <h1>{first ? `${first}'s Locker` : 'Your Racquets'}</h1>
      </div>
      <a class="banner-btn optic" href="#/racquet/new">+ Racquet</a>
    </div>

    <div class="banner-strip">
      {#if cards.length === 0}
        <span class="banner-stat">Add a racquet to start tracking string life.</span>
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
  {/if}

  {#each cards as { r, job, names, ev } (r.id)}
    <section class="bag-card {ev?.status ?? 'unstrung'}">
      <a class="bag-card-link" href="#/racquet/{r.id}">
        <div class="bag-card-top">
          <div class="grow">
            <div class="bag-brand">{r.brand || 'Frame'}</div>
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
                {#if job.gauge}
                  <span>· {job.gauge}</span>
                {/if}
              </div>
              <div class="bag-spec-line" style="color:var(--ink-2)">
                <span>{ev.playedHours.toFixed(1)}/{ev.limit.hours} h</span>
                <span>· {ev.daysSince}/{ev.limit.days} d</span>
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
          <a class="btn sm" href="#/racquet/{r.id}/cut">Cut string</a>
        {:else}
          <a class="btn primary sm" href="#/racquet/{r.id}/string">Install string</a>
        {/if}
      </div>
    </section>
  {/each}
</main>
