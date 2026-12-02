<script lang="ts">
  import { racquetTitle, stringNames, stringTypeOf } from '../lib/catalog';
  import { addStringJob, limits, profile, racquets, stringJobs, updateStringJob } from '../lib/db';
  import { formatTension, toDateStr } from '../lib/restring';
  import { back, go } from '../lib/router';
  import StringPicker from '../lib/StringPicker.svelte';
  import type { Setup, StringJob } from '../lib/types';

  let {
    racquetId,
    jobId = undefined,
    copyJobId = undefined,
  }: { racquetId: string; jobId?: string; copyJobId?: string } = $props();

  const racquet = $derived($racquets.find((r) => r.id === racquetId));
  const jobs = $derived($stringJobs.filter((j) => j.racquetId === racquetId));
  const editJob = $derived(jobId ? jobs.find((j) => j.id === jobId) : undefined);
  const copyJob = $derived(!jobId && copyJobId ? jobs.find((j) => j.id === copyJobId) : undefined);
  const unit = $derived(editJob?.unit ?? $profile?.unit ?? 'lb');
  const activeJob = $derived(jobs.find((j) => j.id === racquet?.activeStringJobId && j.status === 'active'));
  // Editing never needs the "cut first" gate.
  const active = $derived(jobId ? undefined : activeJob);
  // Most recent finished string: offered as a one-tap starting point for the next one.
  const last = $derived(
    jobs.filter((j) => j.id !== active?.id).sort((a, b) => b.createdAt - a.createdAt)[0],
  );

  let setup = $state<Setup>('full');
  let mainsBrand = $state('');
  let mainsModel = $state('');
  let crossesBrand = $state('');
  let crossesModel = $state('');
  let gauge = $state('');
  let tensionMain = $state<number | null>(null);
  let tensionCross = $state<number | null>(null);
  let strungAt = $state(toDateStr(new Date()));
  let cost = $state<number | null>(null);
  let copiedBanner = $state<string | null>(null);

  const today = toDateStr(new Date());

  function applyFromJob(source: StringJob) {
    setup = source.setup;
    mainsBrand = source.mainsBrand ?? '';
    mainsModel = source.mainsModel ?? '';
    crossesBrand = source.crossesBrand ?? '';
    crossesModel = source.crossesModel ?? '';
    gauge = source.gauge;
    tensionMain = source.tensionMain;
    tensionCross = source.tensionCross;
  }

  function useLast() {
    if (!last) return;
    applyFromJob(last);
    const n = stringNames(last);
    copiedBanner = `${n.mains}${last.setup === 'hybrid' ? ` / ${n.crosses}` : ''} · ${formatTension(last)}`;
  }

  function clearPrefill() {
    setup = 'full';
    mainsBrand = '';
    mainsModel = '';
    crossesBrand = '';
    crossesModel = '';
    gauge = '';
    tensionMain = null;
    tensionCross = null;
    copiedBanner = null;
  }

  // Edit mode: prefill once, when the job arrives (data may load after the page).
  let filled = false;
  $effect(() => {
    const j = editJob;
    if (!j || filled) return;
    filled = true;
    applyFromJob(j);
    strungAt = j.strungAt;
    cost = j.cost;
  });

  // Reuse setup mode: prefill once when coming from String History.
  let copiedOnce = false;
  $effect(() => {
    const src = copyJob;
    if (!src || copiedOnce || jobId) return;
    copiedOnce = true;
    applyFromJob(src);
    const n = stringNames(src);
    copiedBanner = `${n.mains}${src.setup === 'hybrid' ? ` / ${n.crosses}` : ''} · ${formatTension(src)}`;
  });

  function save(e: Event) {
    e.preventDefault();
    const full = setup === 'full';
    const cBrand = full ? mainsBrand : crossesBrand;
    const cModel = full ? mainsModel : crossesModel;
    const mainsType = stringTypeOf(mainsBrand, mainsModel);
    const crossesType = stringTypeOf(cBrand, cModel);
    if (!mainsType || !crossesType) return;

    if (jobId) {
      updateStringJob(jobId, {
        setup,
        mainsType,
        crossesType,
        mainsBrand,
        mainsModel,
        crossesBrand: cBrand,
        crossesModel: cModel,
        mainsName: `${mainsBrand} ${mainsModel}`,
        crossesName: `${cBrand} ${cModel}`,
        gauge: gauge.trim(),
        tensionMain: tensionMain || null,
        tensionCross: tensionCross || null,
        strungAt,
        cost: cost || null,
      });
      back(`/racquet/${racquetId}`);
      return;
    }

    addStringJob({
      racquetId,
      setup,
      mainsType,
      crossesType,
      mainsBrand,
      mainsModel,
      crossesBrand: cBrand,
      crossesModel: cModel,
      mainsName: `${mainsBrand} ${mainsModel}`,
      crossesName: `${cBrand} ${cModel}`,
      gauge: gauge.trim(),
      tensionMain: tensionMain || null,
      tensionCross: tensionCross || null,
      unit,
      strungAt,
      cost: cost || null,
    });
    go(`/racquet/${racquetId}`, true);
  }

  const cutHref = $derived(
    copyJobId
      ? `#/racquet/${racquetId}/cut?nextCopy=${encodeURIComponent(copyJobId)}`
      : `#/racquet/${racquetId}/cut`,
  );
</script>

<main class="page">
  <div class="topbar">
    <button type="button" class="back-btn" onclick={() => back(`/racquet/${racquetId}`)}>‹ Back</button>
    <h1>{jobId ? 'Edit string' : 'Install string'}</h1>
  </div>

  {#if racquet}
    <p class="eyebrow-label" style="margin-bottom:0.8rem">Racquet · {racquetTitle(racquet)}</p>
  {/if}

  {#if active}
    <div class="card">
      <h3>Active string installed</h3>
      <p class="muted" style="margin-top:0.35rem">
        Cut the current string first to archive it in history, then install the new setup.
      </p>
      <a class="btn primary block" style="margin-top:1rem" href={cutHref}>Cut current string</a>
    </div>
  {:else}
    <form onsubmit={save}>
      {#if copiedBanner}
        <div class="notice">
          <div class="grow">
            <div class="eyebrow-label">Setup prefilled</div>
            <div style="font-weight:600;margin-top:0.1rem">{copiedBanner}</div>
          </div>
          <button type="button" class="link" onclick={clearPrefill}>Clear</button>
        </div>
      {:else if last && !jobId}
        <button type="button" class="subtle block" style="margin-bottom:0.85rem" onclick={useLast}>
          Same as last string
        </button>
      {/if}

      <div class="segment" role="group" aria-label="String setup">
        <button type="button" class:on={setup === 'full'} onclick={() => (setup = 'full')}>Full bed</button>
        <button type="button" class:on={setup === 'hybrid'} onclick={() => (setup = 'hybrid')}>Hybrid</button>
      </div>

      <div class="card" style="margin-top:0.85rem">
        <StringPicker
          title={setup === 'hybrid' ? 'Mains' : 'String'}
          bind:brand={mainsBrand}
          bind:model={mainsModel}
          limits={$limits}
        />
      </div>

      {#if setup === 'hybrid'}
        <div class="card">
          <StringPicker title="Crosses" bind:brand={crossesBrand} bind:model={crossesModel} limits={$limits} />
        </div>
      {/if}

      <div class="card">
        <h2>Tension & Gauge ({unit})</h2>
        <div class="row">
          <label class="grow">Mains<input type="number" inputmode="decimal" step="0.5" min="0" bind:value={tensionMain} /></label>
          <label class="grow">Crosses<input type="number" inputmode="decimal" step="0.5" min="0" bind:value={tensionCross} /></label>
        </div>
        <label>Gauge<input bind:value={gauge} placeholder="e.g. 1.25 mm or 16L" /></label>
      </div>

      <div class="card">
        <h2>Stringing details</h2>
        <div class="row">
          <label class="grow">Date strung<input type="date" bind:value={strungAt} max={today} required /></label>
          <label class="grow">Cost (optional)<input type="number" inputmode="decimal" min="0" step="any" bind:value={cost} /></label>
        </div>
      </div>

      <button class="primary block">{jobId ? 'Save changes' : 'Save string'}</button>
    </form>
  {/if}
</main>
