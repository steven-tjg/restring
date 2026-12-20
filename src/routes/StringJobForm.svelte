<script lang="ts">
  import {
    HYBRID_PACKS,
    STRINGER_OPTIONS,
    racquetTitle,
    stringNames,
    stringTypeOf,
  } from '../lib/catalog';
  import { pendingSetupPrefill, publicStringNames } from '../lib/community';
  import { addStringJob, limits, profile, racquets, say, stringJobs, updateStringJob } from '../lib/db';
  import {
    CUT_REASONS,
    convertTension,
    formatAltTension,
    formatTension,
    resolveGauges,
    summarizeGauge,
    toDateStr,
  } from '../lib/restring';
  import { back, go } from '../lib/router';
  import StringPicker from '../lib/StringPicker.svelte';
  import type { CutReason, PublicStringSetup, Setup, StringJob } from '../lib/types';

  let {
    racquetId,
    jobId = undefined,
    copyJobId = undefined,
    prefill = undefined,
  }: { racquetId: string; jobId?: string; copyJobId?: string; prefill?: string } = $props();

  const racquet = $derived($racquets.find((r) => r.id === racquetId));
  const jobs = $derived($stringJobs.filter((j) => j.racquetId === racquetId));
  const editJob = $derived(jobId ? jobs.find((j) => j.id === jobId) : undefined);
  const copyJob = $derived(!jobId && copyJobId ? $stringJobs.find((j) => j.id === copyJobId) : undefined);
  const unit = $derived(editJob?.unit ?? $profile?.unit ?? 'lb');
  const activeJob = $derived(jobs.find((j) => j.id === racquet?.activeStringJobId && j.status === 'active'));
  // Editing never needs the "cut first" gate.
  const active = $derived(jobId ? undefined : activeJob);
  const isPastEdit = $derived(Boolean(jobId && editJob && editJob.status !== 'active'));
  // Most recent finished string on this racquet: offered as a one-tap starting point.
  const last = $derived(
    jobs.filter((j) => j.id !== active?.id).sort((a, b) => b.createdAt - a.createdAt)[0],
  );

  // Latest string setup from other racquets in the bag for quick multi-racquet copying.
  const otherBagSetups = $derived.by(() => {
    if (jobId) return [] as Array<{ racquetName: string; job: StringJob; label: string }>;
    const out: Array<{ racquetName: string; job: StringJob; label: string }> = [];
    for (const r of $racquets) {
      if (r.id === racquetId) continue;
      const rJobs = $stringJobs.filter((j) => j.racquetId === r.id);
      if (!rJobs.length) continue;
      const picked =
        rJobs.find((j) => j.id === r.activeStringJobId && j.status === 'active') ??
        [...rJobs].sort((a, b) => b.createdAt - a.createdAt)[0];
      if (!picked) continue;
      const n = stringNames(picked);
      const str = picked.setup === 'hybrid' ? `${n.mains} / ${n.crosses}` : n.mains;
      out.push({ racquetName: racquetTitle(r), job: picked, label: `${racquetTitle(r)} — ${str}` });
    }
    return out;
  });

  type StringerChoice = '' | (typeof STRINGER_OPTIONS)[number] | 'Other';

  let setup = $state<Setup>('full');
  let mainsBrand = $state('');
  let mainsModel = $state('');
  let mainsGauge = $state('');
  let crossesBrand = $state('');
  let crossesModel = $state('');
  let crossesGauge = $state('');
  let tensionMain = $state<number | null>(null);
  let tensionCross = $state<number | null>(null);
  let crossTouched = $state(false);
  let strungAt = $state(toDateStr(new Date()));
  let cost = $state<number | null>(null);
  let stringerChoice = $state<StringerChoice>('');
  let customStringer = $state('');
  let notes = $state('');
  let endedAt = $state('');
  let endReason = $state<CutReason | null>(null);
  let copiedBanner = $state<string | null>(null);
  let otherPickId = $state('');
  let hybridPackId = $state('');

  const today = toDateStr(new Date());
  const dropStep = $derived(unit === 'kg' ? 1 : 2);
  const altTensionHint = $derived(formatAltTension(tensionMain, tensionCross, unit));

  type SetupSource = Pick<
    StringJob,
    | 'setup'
    | 'mainsBrand'
    | 'mainsModel'
    | 'crossesBrand'
    | 'crossesModel'
    | 'gauge'
    | 'gaugeMain'
    | 'gaugeCross'
    | 'tensionMain'
    | 'tensionCross'
    | 'unit'
    | 'notes'
  > & { stringer?: string };

  function applyStringer(value?: string) {
    const trimmed = value?.trim() ?? '';
    if (!trimmed) {
      stringerChoice = '';
      customStringer = '';
    } else if ((STRINGER_OPTIONS as readonly string[]).includes(trimmed)) {
      stringerChoice = trimmed as (typeof STRINGER_OPTIONS)[number];
      customStringer = '';
    } else {
      stringerChoice = 'Other';
      customStringer = trimmed;
    }
  }

  function resolvedStringer(): string {
    return stringerChoice === 'Other' ? customStringer.trim() : stringerChoice;
  }

  function applyFromJob(
    source: SetupSource,
    convertUnit: boolean,
    includeNotes = true,
    includeStringer = false,
  ): boolean {
    setup = source.setup;
    mainsBrand = source.mainsBrand ?? '';
    mainsModel = source.mainsModel ?? '';
    crossesBrand = source.crossesBrand ?? '';
    crossesModel = source.crossesModel ?? '';
    const gauges = resolveGauges(source);
    mainsGauge = gauges.main;
    crossesGauge = gauges.cross;
    notes = includeNotes ? (source.notes ?? '') : '';
    if (includeStringer) applyStringer(source.stringer);

    const converted = convertUnit && source.unit !== unit;
    tensionMain =
      source.tensionMain !== null
        ? converted
          ? convertTension(source.tensionMain, source.unit, unit)
          : source.tensionMain
        : null;
    tensionCross =
      source.tensionCross !== null
        ? converted
          ? convertTension(source.tensionCross, source.unit, unit)
          : source.tensionCross
        : null;
    crossTouched = tensionMain !== tensionCross;
    return converted;
  }

  function applyCopySource(source: StringJob, prefix?: string) {
    const converted = applyFromJob(source, true, true, true);
    const n = stringNames(source);
    const tensionText = formatTension({ tensionMain, tensionCross, unit });
    const title = `${n.mains}${source.setup === 'hybrid' ? ` / ${n.crosses}` : ''} · ${tensionText}`;
    const suffix = converted ? ` (converted from ${source.unit})` : '';
    copiedBanner = `${prefix ? `${prefix}: ` : ''}${title}${suffix}`;
  }

  function applyPlayerPrefill(playerName: string, source: PublicStringSetup) {
    const converted = applyFromJob(source, true, false);
    const n = publicStringNames(source);
    const tensionText = formatTension({ tensionMain, tensionCross, unit });
    const title = `${n.mains}${source.setup === 'hybrid' ? ` / ${n.crosses}` : ''} · ${tensionText}`;
    const suffix = converted ? ` (converted from ${source.unit})` : '';
    copiedBanner = `From ${playerName}: ${title}${suffix}`;
  }

  function useLast() {
    if (!last) return;
    applyCopySource(last);
  }

  function pickOtherRacquet(e: Event) {
    const pickedId = (e.currentTarget as HTMLSelectElement).value;
    otherPickId = '';
    const match = otherBagSetups.find((o) => o.job.id === pickedId);
    if (!match) return;
    applyCopySource(match.job, match.racquetName);
  }

  function pickHybridPack(e: Event) {
    const pickedId = (e.currentTarget as HTMLSelectElement).value;
    hybridPackId = '';
    const pack = HYBRID_PACKS.find((p) => p.id === pickedId);
    if (!pack) return;
    mainsBrand = pack.mains.brand;
    mainsModel = pack.mains.model;
    mainsGauge = pack.mains.gauge ?? '';
    crossesBrand = pack.crosses.brand;
    crossesModel = pack.crosses.model;
    crossesGauge = pack.crosses.gauge ?? '';
    if (!notes.trim()) notes = `${pack.brand} ${pack.name}`;
  }

  function swapMainsCrosses() {
    [mainsBrand, crossesBrand] = [crossesBrand, mainsBrand];
    [mainsModel, crossesModel] = [crossesModel, mainsModel];
    [mainsGauge, crossesGauge] = [crossesGauge, mainsGauge];
  }

  function clearPrefill() {
    setup = 'full';
    mainsBrand = '';
    mainsModel = '';
    mainsGauge = '';
    crossesBrand = '';
    crossesModel = '';
    crossesGauge = '';
    tensionMain = null;
    tensionCross = null;
    crossTouched = false;
    stringerChoice = '';
    customStringer = '';
    notes = '';
    copiedBanner = null;
  }

  function onMainTensionInput() {
    if (!crossTouched) tensionCross = tensionMain;
  }

  function onCrossTensionInput() {
    crossTouched = true;
  }

  function syncCrossSame() {
    tensionCross = tensionMain;
    crossTouched = false;
  }

  function dropCrossTension() {
    if (!tensionMain || tensionMain <= 0) return;
    tensionCross = Math.max(0, +(tensionMain - dropStep).toFixed(1));
    crossTouched = true;
  }

  // Edit mode: prefill once, when the job arrives (data may load after the page).
  let filled = false;
  $effect(() => {
    const j = editJob;
    if (!j || filled) return;
    filled = true;
    applyFromJob(j, false, true, true);
    strungAt = j.strungAt;
    cost = j.cost;
    endedAt = j.endedAt ?? '';
    endReason = j.endReason ?? null;
  });

  // Reuse setup mode: prefill once when coming from String History.
  let copiedOnce = false;
  $effect(() => {
    const src = copyJob;
    if (!src || copiedOnce || jobId) return;
    copiedOnce = true;
    applyCopySource(src);
  });

  // Players tab "Try this setup" mode: prefill once the racquet is unstrung, then clear hand-off.
  let playerPrefilledOnce = false;
  $effect(() => {
    const src = prefill === 'player' ? $pendingSetupPrefill : null;
    if (!src || playerPrefilledOnce || jobId || active) return;
    playerPrefilledOnce = true;
    applyPlayerPrefill(src.playerName, src.setup);
    pendingSetupPrefill.set(null);
  });

  function save(e: Event) {
    e.preventDefault();
    const full = setup === 'full';
    const cBrand = full ? mainsBrand : crossesBrand;
    const cModel = full ? mainsModel : crossesModel;
    const mainsType = stringTypeOf(mainsBrand, mainsModel);
    const crossesType = stringTypeOf(cBrand, cModel);
    if (!mainsType || !crossesType) return;

    const gMain = mainsGauge.trim();
    const gCross = full ? gMain : crossesGauge.trim();
    const gauge = summarizeGauge(setup, gMain, gCross);
    const stringer = resolvedStringer();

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
        gauge,
        gaugeMain: gMain,
        gaugeCross: gCross,
        tensionMain: tensionMain || null,
        tensionCross: tensionCross || null,
        strungAt,
        cost: cost || null,
        stringer,
        notes: notes.trim(),
        ...(isPastEdit
          ? {
              endedAt: endedAt || null,
              ...(endReason ? { endReason } : {}),
            }
          : {}),
      });
      say('String updated');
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
      gauge,
      gaugeMain: gMain,
      gaugeCross: gCross,
      tensionMain: tensionMain || null,
      tensionCross: tensionCross || null,
      unit,
      strungAt,
      cost: cost || null,
      stringer,
      notes: notes.trim(),
    });
    say('String installed');
    go(`/racquet/${racquetId}`, true);
  }

  const cutHref = $derived(
    copyJobId
      ? `#/racquet/${racquetId}/cut?nextCopy=${encodeURIComponent(copyJobId)}`
      : prefill
        ? `#/racquet/${racquetId}/cut?nextPrefill=${encodeURIComponent(prefill)}`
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
      {:else if !jobId && (last || otherBagSetups.length)}
        <div class="stack" style="margin-bottom:0.85rem">
          {#if last}
            <button type="button" class="subtle block" onclick={useLast}>
              Same as last string
            </button>
          {/if}
          {#if otherBagSetups.length}
            <select
              aria-label="Copy setup from another racquet"
              bind:value={otherPickId}
              onchange={pickOtherRacquet}
            >
              <option value="">Copy setup from another racquet…</option>
              {#each otherBagSetups as item (item.job.id)}
                <option value={item.job.id}>{item.label}</option>
              {/each}
            </select>
          {/if}
        </div>
      {/if}

      <div class="segment" role="group" aria-label="String setup">
        <button type="button" class:on={setup === 'full'} onclick={() => (setup = 'full')}>Full bed</button>
        <button type="button" class:on={setup === 'hybrid'} onclick={() => (setup = 'hybrid')}>Hybrid</button>
      </div>

      {#if setup === 'hybrid' && HYBRID_PACKS.length}
        <div class="stack" style="margin-top:0.85rem">
          <select
            aria-label="Hybrid pack preset"
            bind:value={hybridPackId}
            onchange={pickHybridPack}
          >
            <option value="">Quick-fill from hybrid pack (optional)…</option>
            {#each HYBRID_PACKS as pack (pack.id)}
              <option value={pack.id}>
                {pack.brand} {pack.name} ({pack.mains.model} / {pack.crosses.model})
              </option>
            {/each}
          </select>
        </div>
      {/if}

      <div class="card" style="margin-top:0.85rem">
        <StringPicker
          title={setup === 'hybrid' ? 'Mains' : 'String'}
          bind:brand={mainsBrand}
          bind:model={mainsModel}
          bind:gauge={mainsGauge}
          limits={$limits}
        />
      </div>

      {#if setup === 'hybrid'}
        {#if mainsBrand || crossesBrand}
          <div style="display:flex;justify-content:center;margin:-0.2rem 0 0.65rem">
            <button type="button" class="pill-btn" onclick={swapMainsCrosses}>
              ⇅ Swap mains ↔ crosses
            </button>
          </div>
        {/if}
        <div class="card">
          <StringPicker
            title="Crosses"
            bind:brand={crossesBrand}
            bind:model={crossesModel}
            bind:gauge={crossesGauge}
            limits={$limits}
          />
        </div>
      {/if}

      <div class="card">
        <div class="row between" style="margin-bottom:0.35rem">
          <h2 style="margin:0">Tension ({unit})</h2>
          {#if tensionMain && tensionMain > 0}
            <div class="row" style="gap:0.35rem">
              <button
                type="button"
                class="pill-btn"
                class:on={tensionCross === tensionMain}
                onclick={syncCrossSame}
              >
                Same
              </button>
              <button
                type="button"
                class="pill-btn"
                class:on={tensionCross === +(tensionMain - dropStep).toFixed(1)}
                onclick={dropCrossTension}
              >
                -{dropStep} X
              </button>
            </div>
          {/if}
        </div>
        <div class="row">
          <label class="grow">
            Mains
            <input
              type="number"
              inputmode="decimal"
              step="0.5"
              min="0"
              bind:value={tensionMain}
              oninput={onMainTensionInput}
            />
          </label>
          <label class="grow">
            Crosses
            <input
              type="number"
              inputmode="decimal"
              step="0.5"
              min="0"
              bind:value={tensionCross}
              oninput={onCrossTensionInput}
            />
          </label>
        </div>
        {#if altTensionHint}
          <div class="tension-hint mono">{altTensionHint}</div>
        {/if}
      </div>

      <div class="card">
        <h2>Stringing details</h2>
        <div class="row">
          <label class="grow">Date strung<input type="date" bind:value={strungAt} max={today} required /></label>
          <label class="grow">Cost (optional)<input type="number" inputmode="decimal" min="0" step="any" bind:value={cost} /></label>
        </div>

        <div class="eyebrow-label" style="margin-top:0.95rem">Strung at (optional)</div>
        <div class="chips" style="margin-top:0.45rem">
          {#each STRINGER_OPTIONS as opt (opt)}
            <button
              type="button"
              class="chip"
              class:on={stringerChoice === opt}
              onclick={() => (stringerChoice = stringerChoice === opt ? '' : opt)}
            >
              {opt}
            </button>
          {/each}
          <button
            type="button"
            class="chip"
            class:on={stringerChoice === 'Other'}
            onclick={() => (stringerChoice = stringerChoice === 'Other' ? '' : 'Other')}
          >
            Other
          </button>
        </div>
        {#if stringerChoice === 'Other'}
          <label>
            Stringer / shop name
            <input
              bind:value={customStringer}
              placeholder="e.g. Local pro shop, Self-strung"
              maxlength="60"
              required
            />
          </label>
        {/if}

        <label>
          Notes (optional)
          <input
            bind:value={notes}
            placeholder="e.g. Pre-stretched, feel, stiffness"
            maxlength="140"
          />
        </label>
      </div>

      {#if isPastEdit}
        <div class="card">
          <h2>Cut details</h2>
          <label>
            Cut date
            <input type="date" bind:value={endedAt} min={strungAt} max={today} />
          </label>
          <div class="eyebrow-label" style="margin-top:0.9rem">Reason for cutting</div>
          <div class="chips" style="margin-top:0.45rem">
            {#each CUT_REASONS as r (r.value)}
              <button
                type="button"
                class="chip"
                class:on={endReason === r.value}
                onclick={() => (endReason = r.value)}
              >
                {r.label}
              </button>
            {/each}
          </div>
        </div>
      {/if}

      <button class="primary block">{jobId ? 'Save changes' : 'Save string'}</button>
    </form>
  {/if}
</main>
