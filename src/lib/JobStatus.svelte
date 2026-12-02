<script lang="ts">
  import Ring from './Ring.svelte';
  import { formatShortDate, jobLabel, statusFor, toDateStr, type Evaluation } from './restring';
  import type { StringJob } from './types';

  let { job, ev, showTips = false }: { job: StringJob; ev: Evaluation; showTips?: boolean } = $props();

  const statusLabel = $derived(
    ev.status === 'now' ? 'Restring now' : ev.status === 'soon' ? 'Restring soon' : 'Good',
  );
  const targetDate = $derived(formatShortDate(toDateStr(ev.restringOn)));
  const headline = $derived(
    ev.status === 'now'
      ? 'Limit reached'
      : ev.daysLeft === 0
        ? 'Restring today'
        : `~${ev.daysLeft} day${ev.daysLeft === 1 ? '' : 's'} left`,
  );
  const hoursWidth = $derived(Math.min(100, Math.max(0, ev.hoursPct * 100)));
  const daysWidth = $derived(Math.min(100, Math.max(0, ev.daysPct * 100)));
  const hoursStatus = $derived(statusFor(ev.hoursPct));
  const daysStatus = $derived(statusFor(ev.daysPct));
</script>

<div class="row" style="gap:0.95rem">
  <Ring pct={ev.pct} status={ev.status} size={86} showSub />
  <div class="grow">
    <div class="row wrap" style="gap:0.4rem;margin-bottom:0.35rem">
      <span class="tag {ev.status}">
        <span class="dot {ev.status}"></span>{statusLabel}
      </span>
      <span class="tag outline">{jobLabel(job)}</span>
    </div>
    <div style="font-size:1.15rem;font-weight:700;letter-spacing:-0.02em;line-height:1.2">
      {headline}
    </div>
    <p class="muted mono" style="font-size:0.76rem;margin-top:0.2rem">
      {#if ev.status === 'now'}
        Driven by {ev.reason === 'hours' ? 'playtime hours' : 'days since stringing'}
      {:else if ev.daysLeft === 0}
        Target date: today
      {:else}
        Est. restring · {targetDate}
      {/if}
    </p>
  </div>
</div>

<div class="wear-bars">
  <div class="wear-metric">
    <div class="wear-row">
      <span class="wear-k">Hours</span>
      <span class="wear-v">{ev.playedHours.toFixed(1)} / {ev.limit.hours} h</span>
    </div>
    <div class="bar-track">
      <div class="bar-fill {hoursStatus}" style="width:{hoursWidth}%"></div>
    </div>
  </div>
  <div class="wear-metric">
    <div class="wear-row">
      <span class="wear-k">Age</span>
      <span class="wear-v">{ev.daysSince} / {ev.limit.days} d</span>
    </div>
    <div class="bar-track">
      <div class="bar-fill {daysStatus}" style="width:{daysWidth}%"></div>
    </div>
  </div>
</div>

{#if ev.status !== 'now' && ev.weeklyHours === 0}
  <p class="muted" style="margin-top:0.65rem;font-size:0.82rem">
    Log playtime to refine the projected restring date.
  </p>
{/if}

{#if showTips && ev.tips.length}
  <div class="tip-box">
    <ul>
      {#each ev.tips as t}
        <li>{t}</li>
      {/each}
    </ul>
  </div>
{/if}
