<script lang="ts">
  import { isAdmin } from '../lib/admin';
  import {
    adminAddRacquet,
    adminAddStringJob,
    adminCutStringJob,
    adminDeleteRacquet,
    adminSaveProfile,
    adminUpdateRacquet,
    adminUpdateStringJob,
    subscribeTargetUser,
  } from '../lib/adminDb';
  import { user } from '../lib/auth';
  import {
    STRINGER_OPTIONS,
    racquetBrands,
    racquetModels,
    racquetNickname,
    racquetTitle,
    stringNames,
    stringTypeOf,
    withCurrent,
  } from '../lib/catalog';
  import { say } from '../lib/db';
  import {
    PLAY_STYLES,
    isValidPlayStyle,
    normalizePlayStyle,
    normalizeRatingSystem,
    normalizeSkillRating,
    ratingOptionsFor,
  } from '../lib/profileOptions';
  import {
    CUT_REASONS,
    formatGauge,
    formatTension,
    mergeLimits,
    resolveGauges,
    summarizeGauge,
    toDateStr,
  } from '../lib/restring';
  import { back, go } from '../lib/router';
  import StringPicker from '../lib/StringPicker.svelte';
  import type { CutReason, Profile, Racquet, RatingSystem, Setup, StringJob, Unit } from '../lib/types';

  let { uid: targetUid }: { uid: string } = $props();

  const allowed = $derived(isAdmin($user?.uid));

  let targetProfile = $state<Profile | null>(null);
  let targetRacquets = $state<Racquet[]>([]);
  let targetJobs = $state<StringJob[]>([]);
  let ready = $state(false);
  let error = $state('');

  // Profile form state
  let name = $state('');
  let playStyle = $state('');
  let ratingSystem = $state<RatingSystem | ''>('');
  let skillRating = $state('');
  let unit = $state<Unit>('lb');
  let shareSetup = $state(false);
  let profileDirty = $state(false);

  // Racquet form state (null = closed, 'new' = add, string = editing racquet id)
  let racquetFormMode = $state<string | null>(null);
  let rBrand = $state('');
  let rModel = $state('');
  let rNickname = $state('');

  // String job form state
  let stringFormRacquetId = $state<string | null>(null);
  let stringFormJobId = $state<string | null>(null);
  let sSetup = $state<Setup>('full');
  let sMainsBrand = $state('');
  let sMainsModel = $state('');
  let sMainsGauge = $state('');
  let sCrossesBrand = $state('');
  let sCrossesModel = $state('');
  let sCrossesGauge = $state('');
  let sTensionMain = $state<number | null>(null);
  let sTensionCross = $state<number | null>(null);
  let sUnit = $state<Unit>('lb');
  let sStrungAt = $state(toDateStr(new Date()));
  let sCost = $state<number | null>(null);
  let sStringerChoice = $state('');
  let sCustomStringer = $state('');
  let sNotes = $state('');

  // Cut form state
  let cutJob = $state<StringJob | null>(null);
  let cutDate = $state(toDateStr(new Date()));
  let cutReason = $state<CutReason>('worn');

  const targetLimits = $derived(mergeLimits(targetProfile?.customLimits));
  const ratingOptions = $derived(ratingSystem ? ratingOptionsFor(ratingSystem) : []);
  const legacyPlayStyle = $derived(
    targetProfile?.playStyle && !isValidPlayStyle(targetProfile.playStyle) ? targetProfile.playStyle : '',
  );
  const rBrandOptions = $derived(withCurrent(racquetBrands(), rBrand));
  const rModelOptions = $derived(withCurrent(racquetModels(rBrand), rModel));
  const today = toDateStr(new Date());

  $effect(() => {
    if (!allowed || !targetUid) return;
    error = '';
    ready = false;
    profileDirty = false;
    const unsub = subscribeTargetUser(
      targetUid,
      (data) => {
        targetProfile = data.profile;
        targetRacquets = data.racquets;
        targetJobs = data.stringJobs;
        ready = data.ready;
      },
      (msg) => {
        error = msg;
        ready = true;
      },
    );
    return () => unsub();
  });

  $effect(() => {
    if (!profileDirty && targetProfile) {
      name = targetProfile.name;
      playStyle = normalizePlayStyle(targetProfile.playStyle);
      const sys = normalizeRatingSystem(targetProfile.ratingSystem);
      const val = normalizeSkillRating(sys, targetProfile.skillRating);
      ratingSystem = val && sys ? sys : '';
      skillRating = val;
      unit = targetProfile.unit;
      shareSetup = Boolean(targetProfile.shareSetup);
    }
  });

  function selectRatingSystem(next: RatingSystem | '') {
    if (ratingSystem === next) return;
    ratingSystem = next;
    skillRating =
      next && next === targetProfile?.ratingSystem
        ? normalizeSkillRating(next, targetProfile.skillRating)
        : '';
    profileDirty = true;
  }

  function saveProfile(e: Event) {
    e.preventDefault();
    if (!targetProfile || !name.trim()) return;
    const validStyle = normalizePlayStyle(playStyle);
    const validSystem = normalizeRatingSystem(ratingSystem);
    const validRating = normalizeSkillRating(validSystem, skillRating);
    if (validSystem && !validRating) {
      say(`Select a ${validSystem.toUpperCase()} level or choose None`);
      return;
    }
    adminSaveProfile(
      targetUid,
      {
        name: name.trim(),
        playStyle: validStyle,
        ratingSystem: validRating ? validSystem : null,
        skillRating: validRating,
        unit,
        shareSetup,
      },
      targetProfile,
      targetRacquets,
      targetJobs,
    );
    profileDirty = false;
    say('User profile updated');
  }

  function openNewRacquet() {
    stringFormRacquetId = null;
    stringFormJobId = null;
    cutJob = null;
    racquetFormMode = 'new';
    rBrand = '';
    rModel = '';
    rNickname = '';
  }

  function openEditRacquet(r: Racquet) {
    stringFormRacquetId = null;
    stringFormJobId = null;
    cutJob = null;
    racquetFormMode = r.id;
    rBrand = r.brand;
    rModel = r.model;
    rNickname = racquetNickname(r);
  }

  function saveRacquet(e: Event) {
    e.preventDefault();
    if (!targetProfile || !rBrand || !rModel) return;
    const data = { name: rNickname.trim() || `${rBrand} ${rModel}`, brand: rBrand, model: rModel };
    if (racquetFormMode === 'new') {
      adminAddRacquet(targetUid, data, targetProfile, targetRacquets, targetJobs);
      say('Racquet added for user');
    } else if (racquetFormMode) {
      adminUpdateRacquet(targetUid, racquetFormMode, data, targetProfile, targetRacquets, targetJobs);
      say('Racquet updated');
    }
    racquetFormMode = null;
  }

  function deleteRacquet(r: Racquet) {
    if (!targetProfile) return;
    if (!confirm(`Delete ${racquetTitle(r)} and all its string history for this user?`)) return;
    adminDeleteRacquet(targetUid, r.id, targetProfile, targetRacquets, targetJobs);
    if (racquetFormMode === r.id) racquetFormMode = null;
    if (stringFormRacquetId === r.id) {
      stringFormRacquetId = null;
      stringFormJobId = null;
    }
    say('Racquet deleted');
  }

  function applyStringerChoice(value?: string) {
    const trimmed = value?.trim() ?? '';
    if (!trimmed) {
      sStringerChoice = '';
      sCustomStringer = '';
    } else if ((STRINGER_OPTIONS as readonly string[]).includes(trimmed)) {
      sStringerChoice = trimmed;
      sCustomStringer = '';
    } else {
      sStringerChoice = 'Other';
      sCustomStringer = trimmed;
    }
  }

  function openNewString(racquetId: string) {
    racquetFormMode = null;
    cutJob = null;
    stringFormRacquetId = racquetId;
    stringFormJobId = null;
    sSetup = 'full';
    sMainsBrand = '';
    sMainsModel = '';
    sMainsGauge = '';
    sCrossesBrand = '';
    sCrossesModel = '';
    sCrossesGauge = '';
    sTensionMain = null;
    sTensionCross = null;
    sUnit = targetProfile?.unit ?? 'lb';
    sStrungAt = today;
    sCost = null;
    applyStringerChoice('');
    sNotes = '';
  }

  function openEditString(job: StringJob) {
    racquetFormMode = null;
    cutJob = null;
    stringFormRacquetId = job.racquetId;
    stringFormJobId = job.id;
    sSetup = job.setup;
    sMainsBrand = job.mainsBrand ?? '';
    sMainsModel = job.mainsModel ?? '';
    sCrossesBrand = job.crossesBrand ?? '';
    sCrossesModel = job.crossesModel ?? '';
    const gauges = resolveGauges(job);
    sMainsGauge = gauges.main;
    sCrossesGauge = gauges.cross;
    sTensionMain = job.tensionMain;
    sTensionCross = job.tensionCross;
    sUnit = job.unit;
    sStrungAt = job.strungAt;
    sCost = job.cost;
    applyStringerChoice(job.stringer);
    sNotes = job.notes ?? '';
  }

  function saveString(e: Event) {
    e.preventDefault();
    if (!targetProfile || !stringFormRacquetId) return;
    const full = sSetup === 'full';
    const cBrand = full ? sMainsBrand : sCrossesBrand;
    const cModel = full ? sMainsModel : sCrossesModel;
    const mainsType = stringTypeOf(sMainsBrand, sMainsModel);
    const crossesType = stringTypeOf(cBrand, cModel);
    if (!mainsType || !crossesType) return;

    const gMain = sMainsGauge.trim();
    const gCross = full ? gMain : sCrossesGauge.trim();
    const gauge = summarizeGauge(sSetup, gMain, gCross);
    const stringer = sStringerChoice === 'Other' ? sCustomStringer.trim() : sStringerChoice;

    const payload = {
      setup: sSetup,
      mainsType,
      crossesType,
      mainsBrand: sMainsBrand,
      mainsModel: sMainsModel,
      crossesBrand: cBrand,
      crossesModel: cModel,
      mainsName: `${sMainsBrand} ${sMainsModel}`,
      crossesName: `${cBrand} ${cModel}`,
      gauge,
      gaugeMain: gMain,
      gaugeCross: gCross,
      tensionMain: sTensionMain || null,
      tensionCross: sTensionCross || null,
      unit: sUnit,
      strungAt: sStrungAt,
      cost: sCost || null,
      stringer,
      notes: sNotes.trim(),
    };

    if (stringFormJobId) {
      adminUpdateStringJob(targetUid, stringFormJobId, payload, targetProfile, targetRacquets, targetJobs);
      say('String setup updated');
    } else {
      adminAddStringJob(
        targetUid,
        { racquetId: stringFormRacquetId, ...payload },
        targetProfile,
        targetRacquets,
        targetJobs,
      );
      say('String installed for user');
    }
    stringFormRacquetId = null;
    stringFormJobId = null;
  }

  function openCut(job: StringJob) {
    racquetFormMode = null;
    stringFormRacquetId = null;
    stringFormJobId = null;
    cutJob = job;
    cutDate = today;
    cutReason = 'worn';
  }

  function confirmCut(e: Event) {
    e.preventDefault();
    if (!targetProfile || !cutJob) return;
    adminCutStringJob(targetUid, cutJob, cutDate, cutReason, targetProfile, targetRacquets, targetJobs);
    cutJob = null;
    say('String marked as cut');
  }

  function activeJobFor(r: Racquet): StringJob | undefined {
    return targetJobs.find((j) => j.id === r.activeStringJobId && j.status === 'active');
  }
</script>

<main class="page">
  <div class="topbar">
    <button type="button" class="back-btn" onclick={() => back('/admin')}>‹ Back</button>
    <h1 style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
      {targetProfile?.name || 'Edit user'}
    </h1>
  </div>

  {#if !allowed}
    <section class="card">
      <h2>Access denied</h2>
      <p class="muted" style="margin-top:0.35rem">This screen is restricted to the app administrator.</p>
      <button type="button" class="primary block" style="margin-top:1rem" onclick={() => go('/', true)}>
        Go home
      </button>
    </section>
  {:else if error}
    <section class="card">
      <p class="error" style="margin-top:0">{error}</p>
    </section>
  {:else if !ready}
    <section class="card">
      <p class="muted">Loading user data…</p>
    </section>
  {:else if !targetProfile}
    <section class="card">
      <h2>User not found</h2>
      <p class="muted mono" style="margin-top:0.3rem;overflow-wrap:anywhere">{targetUid}</p>
    </section>
  {:else}
    <div class="notice">
      <div class="grow" style="min-width:0">
        <div style="font-weight:700">Admin editing mode</div>
        <div class="muted mono" style="font-size:0.75rem;overflow-wrap:anywhere">
          {targetProfile.email ? `${targetProfile.email} · ` : ''}{targetUid}
        </div>
      </div>
    </div>

    <form class="card" onsubmit={saveProfile}>
      <h2>Player profile</h2>
      <label>
        Display name
        <input bind:value={name} oninput={() => (profileDirty = true)} required />
      </label>
      <label>
        Play style (optional)
        <select bind:value={playStyle} onchange={() => (profileDirty = true)}>
          <option value="">Not set</option>
          {#each PLAY_STYLES as style (style)}
            <option value={style}>{style}</option>
          {/each}
        </select>
      </label>
      {#if legacyPlayStyle && !playStyle}
        <p class="field-hint">
          Previous style “{legacyPlayStyle}” is outside the preset list. Pick one to replace it.
        </p>
      {/if}

      <div class="field-group">
        <div class="field-label">Skill rating (optional)</div>
        <div class="segment cols-3" role="group" aria-label="Skill rating system">
          <button type="button" class:on={ratingSystem === ''} onclick={() => selectRatingSystem('')}>
            None
          </button>
          <button type="button" class:on={ratingSystem === 'ntrp'} onclick={() => selectRatingSystem('ntrp')}>
            NTRP
          </button>
          <button type="button" class:on={ratingSystem === 'utr'} onclick={() => selectRatingSystem('utr')}>
            UTR
          </button>
        </div>
        {#if ratingSystem}
          <label style="margin-top:0.6rem">
            {ratingSystem.toUpperCase()} level
            <select bind:value={skillRating} onchange={() => (profileDirty = true)} required>
              <option value="">Select {ratingSystem.toUpperCase()} level</option>
              {#each ratingOptions as opt (opt.value)}
                <option value={opt.value}>{opt.label}</option>
              {/each}
            </select>
          </label>
        {/if}
      </div>

      <div class="field-group">
        <div class="field-label">Tension unit</div>
        <div class="segment" role="group" aria-label="Tension unit">
          {#each ['kg', 'lb'] as const as u (u)}
            <button
              type="button"
              class:on={unit === u}
              onclick={() => {
                unit = u;
                profileDirty = true;
              }}
            >
              {u === 'kg' ? 'Kilograms (kg)' : 'Pounds (lb)'}
            </button>
          {/each}
        </div>
      </div>

      <div class="field-group">
        <div class="field-label">Community sharing</div>
        <div class="segment" role="group" aria-label="Share setup on Players tab">
          <button
            type="button"
            class:on={!shareSetup}
            onclick={() => {
              shareSetup = false;
              profileDirty = true;
            }}
          >
            Private
          </button>
          <button
            type="button"
            class:on={shareSetup}
            onclick={() => {
              shareSetup = true;
              profileDirty = true;
            }}
          >
            Shared
          </button>
        </div>
      </div>

      <button class="primary block" style="margin-top:1rem">Save profile</button>
    </form>

    <section class="card">
      <div class="row between" style="margin-bottom:0.65rem">
        <h2 style="margin:0">Racquets & setups ({targetRacquets.length})</h2>
        <button type="button" class="subtle sm" onclick={openNewRacquet}>+ Add racquet</button>
      </div>

      {#if racquetFormMode === 'new'}
        <form class="admin-subform" onsubmit={saveRacquet}>
          <h3 style="margin-bottom:0.4rem">Add racquet</h3>
          <label>
            Brand
            <select bind:value={rBrand} onchange={() => (rModel = '')} required>
              <option value="" disabled>Select brand</option>
              {#each rBrandOptions as b (b)}<option value={b}>{b}</option>{/each}
            </select>
          </label>
          <label>
            Model
            <select bind:value={rModel} disabled={!rBrand} required>
              <option value="" disabled>{rBrand ? 'Select model' : 'Select brand first'}</option>
              {#each rModelOptions as m (m)}<option value={m}>{m}</option>{/each}
            </select>
          </label>
          <label>
            Nickname (optional)
            <input bind:value={rNickname} placeholder="e.g. Match racquet" maxlength="40" />
          </label>
          <div class="row" style="margin-top:0.85rem">
            <button class="primary grow">Save racquet</button>
            <button type="button" class="subtle grow" onclick={() => (racquetFormMode = null)}>Cancel</button>
          </div>
        </form>
      {/if}

      {#if targetRacquets.length === 0}
        <p class="muted" style="font-size:0.88rem">No racquets added yet.</p>
      {:else}
        <div class="stack" style="gap:0.75rem">
          {#each targetRacquets as r (r.id)}
            {@const active = activeJobFor(r)}
            {@const nick = racquetNickname(r)}
            <div class="player-setup">
              <div class="row between start" style="gap:0.5rem">
                <div class="grow" style="min-width:0">
                  <div class="player-racquet">{racquetTitle(r)}</div>
                  {#if nick}<div class="bag-nick">{nick}</div>{/if}
                </div>
                <div class="row" style="gap:0.35rem;flex-shrink:0">
                  <button type="button" class="subtle sm" onclick={() => openEditRacquet(r)}>Edit</button>
                  <button type="button" class="danger sm" onclick={() => deleteRacquet(r)}>Delete</button>
                </div>
              </div>

              {#if racquetFormMode === r.id}
                <form class="admin-subform" style="margin-top:0.65rem" onsubmit={saveRacquet}>
                  <label>
                    Brand
                    <select bind:value={rBrand} onchange={() => (rModel = '')} required>
                      <option value="" disabled>Select brand</option>
                      {#each rBrandOptions as b (b)}<option value={b}>{b}</option>{/each}
                    </select>
                  </label>
                  <label>
                    Model
                    <select bind:value={rModel} disabled={!rBrand} required>
                      <option value="" disabled>{rBrand ? 'Select model' : 'Select brand first'}</option>
                      {#each rModelOptions as m (m)}<option value={m}>{m}</option>{/each}
                    </select>
                  </label>
                  <label>
                    Nickname (optional)
                    <input bind:value={rNickname} placeholder="e.g. Match racquet" maxlength="40" />
                  </label>
                  <div class="row" style="margin-top:0.85rem">
                    <button class="primary grow">Save racquet</button>
                    <button type="button" class="subtle grow" onclick={() => (racquetFormMode = null)}>Cancel</button>
                  </div>
                </form>
              {/if}

              {#if active}
                {@const names = stringNames(active)}
                <div style="margin-top:0.45rem">
                  <div class="player-string-name">
                    {names.mains}{#if active.setup === 'hybrid'} / {names.crosses}{/if}
                  </div>
                  <div class="tl-specs">
                    <span class="spec-pill">{formatTension(active)}</span>
                    {#if formatGauge(active) !== '–'}
                      <span class="spec-pill">{formatGauge(active)}</span>
                    {/if}
                    <span class="spec-pill mono">{active.strungAt}</span>
                  </div>
                  {#if active.notes}
                    <p class="player-note">“{active.notes}”</p>
                  {/if}
                  <div class="row" style="margin-top:0.55rem;gap:0.4rem">
                    <button type="button" class="subtle sm" onclick={() => openEditString(active)}>
                      Edit string
                    </button>
                    <button type="button" class="subtle sm" onclick={() => openCut(active)}>
                      Cut string
                    </button>
                  </div>
                </div>
              {:else}
                <div class="row between" style="margin-top:0.5rem">
                  <span class="tag neutral">Unstrung</span>
                  <button type="button" class="subtle sm" onclick={() => openNewString(r.id)}>
                    + Install string
                  </button>
                </div>
              {/if}

              {#if cutJob && active && cutJob.id === active.id}
                <form class="admin-subform" style="margin-top:0.65rem" onsubmit={confirmCut}>
                  <h3 style="margin-bottom:0.4rem">Cut active string</h3>
                  <label>
                    Cut date
                    <input type="date" bind:value={cutDate} max={today} required />
                  </label>
                  <label>
                    Reason
                    <select bind:value={cutReason}>
                      {#each CUT_REASONS as c (c.value)}
                        <option value={c.value}>{c.label}</option>
                      {/each}
                    </select>
                  </label>
                  <div class="row" style="margin-top:0.85rem">
                    <button class="danger grow">Confirm cut</button>
                    <button type="button" class="subtle grow" onclick={() => (cutJob = null)}>Cancel</button>
                  </div>
                </form>
              {/if}

              {#if stringFormRacquetId === r.id}
                <form class="admin-subform" style="margin-top:0.65rem" onsubmit={saveString}>
                  <h3 style="margin-bottom:0.4rem">
                    {stringFormJobId ? 'Edit string setup' : 'Install string'}
                  </h3>

                  <div class="segment" role="group" aria-label="String setup">
                    <button type="button" class:on={sSetup === 'full'} onclick={() => (sSetup = 'full')}>
                      Full bed
                    </button>
                    <button type="button" class:on={sSetup === 'hybrid'} onclick={() => (sSetup = 'hybrid')}>
                      Hybrid
                    </button>
                  </div>

                  <div style="margin-top:0.75rem">
                    <StringPicker
                      title={sSetup === 'full' ? 'String' : 'Mains'}
                      bind:brand={sMainsBrand}
                      bind:model={sMainsModel}
                      bind:gauge={sMainsGauge}
                      limits={targetLimits}
                    />
                  </div>

                  {#if sSetup === 'hybrid'}
                    <div style="margin-top:0.9rem">
                      <StringPicker
                        title="Crosses"
                        bind:brand={sCrossesBrand}
                        bind:model={sCrossesModel}
                        bind:gauge={sCrossesGauge}
                        limits={targetLimits}
                      />
                    </div>
                  {/if}

                  <div class="field-group" style="margin-top:0.85rem">
                    <div class="field-label">Tension unit</div>
                    <div class="segment">
                      {#each ['kg', 'lb'] as const as u (u)}
                        <button type="button" class:on={sUnit === u} onclick={() => (sUnit = u)}>
                          {u}
                        </button>
                      {/each}
                    </div>
                  </div>

                  <div class="row" style="margin-top:0.6rem">
                    <label class="grow">
                      Mains ({sUnit})
                      <input type="number" inputmode="decimal" step="any" min="0" bind:value={sTensionMain} />
                    </label>
                    <label class="grow">
                      Crosses ({sUnit})
                      <input type="number" inputmode="decimal" step="any" min="0" bind:value={sTensionCross} />
                    </label>
                  </div>

                  <label>
                    Strung date
                    <input type="date" bind:value={sStrungAt} max={today} required />
                  </label>
                  <label>
                    Cost (optional)
                    <input type="number" inputmode="decimal" step="any" min="0" bind:value={sCost} />
                  </label>
                  <label>
                    Stringer (optional)
                    <select bind:value={sStringerChoice}>
                      <option value="">Not specified</option>
                      {#each STRINGER_OPTIONS as opt (opt)}
                        <option value={opt}>{opt}</option>
                      {/each}
                      <option value="Other">Other</option>
                    </select>
                  </label>
                  {#if sStringerChoice === 'Other'}
                    <label>
                      Custom stringer
                      <input bind:value={sCustomStringer} placeholder="Stringer name" />
                    </label>
                  {/if}
                  <label>
                    Notes (optional)
                    <textarea rows="2" bind:value={sNotes} placeholder="String notes…"></textarea>
                  </label>

                  <div class="row" style="margin-top:0.85rem">
                    <button class="primary grow">{stringFormJobId ? 'Save string' : 'Install string'}</button>
                    <button
                      type="button"
                      class="subtle grow"
                      onclick={() => {
                        stringFormRacquetId = null;
                        stringFormJobId = null;
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </section>
  {/if}
</main>
