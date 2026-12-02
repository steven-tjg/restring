<script lang="ts">
  import type { Status } from './restring';

  let {
    pct,
    status,
    size = 76,
    showSub = false,
  }: { pct: number; status: Status; size?: number; showSub?: boolean } = $props();

  const stroke = 6;
  const cx = $derived(size / 2);
  const r = $derived((size - stroke - 8) / 2);
  const tickR1 = $derived(size / 2 - 1);
  const tickR2 = $derived(size / 2 - 4);
  const c = $derived(2 * Math.PI * r);
  const shown = $derived(Math.min(1, Math.max(0, pct)));
  const label = $derived(Math.round(pct * 100));
  const ticks = Array.from({ length: 12 }, (_, i) => (i * Math.PI * 2) / 12);
</script>

<div
  class="ring {status}"
  style="width:{size}px;height:{size}px"
  role="img"
  aria-label="{label} percent of string life used"
>
  <svg width={size} height={size} viewBox="0 0 {size} {size}" aria-hidden="true">
    {#each ticks as a}
      <line
        class="tick"
        x1={cx + Math.cos(a) * tickR1}
        y1={cx + Math.sin(a) * tickR1}
        x2={cx + Math.cos(a) * tickR2}
        y2={cx + Math.sin(a) * tickR2}
        stroke-width="1"
      />
    {/each}
    <g transform="rotate(-90 {cx} {cx})">
      <circle class="track" {cx} cy={cx} {r} fill="none" stroke-width={stroke} />
      <circle
        class="arc"
        {cx}
        cy={cx}
        {r}
        fill="none"
        stroke-width={stroke}
        stroke-linecap="round"
        stroke-dasharray={c}
        stroke-dashoffset={c * (1 - shown)}
      />
    </g>
  </svg>
  <div class="ring-center">
    <span class="ring-pct">{label}<small>%</small></span>
    {#if showSub}<span class="ring-sub">wear</span>{/if}
  </div>
</div>
