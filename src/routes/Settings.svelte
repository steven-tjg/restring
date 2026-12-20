<script lang="ts">
  import { isAdmin } from '../lib/admin';
  import { logOut, user } from '../lib/auth';
  import {
    limits,
    profile,
    racquets,
    saveProfile,
    say,
    sessions,
    setShareSetup,
    setTheme,
    setUnit,
    stringJobs,
  } from '../lib/db';
  import {
    buildJsonExport,
    buildSessionsCsv,
    buildStringJobsCsv,
    downloadTextFile,
    exportStamp,
  } from '../lib/export';
  import {
    PLAY_STYLES,
    isValidPlayStyle,
    normalizePlayStyle,
    normalizeRatingSystem,
    normalizeSkillRating,
    ratingOptionsFor,
  } from '../lib/profileOptions';
  import { go } from '../lib/router';
  import { DEFAULT_LIMITS, STRING_TYPES } from '../lib/stringTypes';
  import { getStoredTheme } from '../lib/theme';
  import type { Limits, RatingSystem, StringType, Theme, Unit } from '../lib/types';
  import { APP_VERSION } from '../lib/version';

  let name = $state($profile?.name ?? '');
  let playStyle = $state(normalizePlayStyle($profile?.playStyle));
  let ratingSystem = $state<RatingSystem | ''>(
    normalizeSkillRating($profile?.ratingSystem, $profile?.skillRating) && $profile?.ratingSystem
      ? $profile.ratingSystem
      : '',
  );
  let skillRating = $state(normalizeSkillRating($profile?.ratingSystem, $profile?.skillRating));
  let profileDirty = $state(false);
  let draft = $state<Limits>(structuredClone($limits));
  let limitsDirty = $state(false);

  const activeTheme = $derived<Theme>($profile?.theme ?? getStoredTheme());
  const isSharing = $derived(Boolean($profile?.shareSetup));
  const showAdmin = $derived(isAdmin($user?.uid));
  const legacyPlayStyle = $derived(
    $profile?.playStyle && !isValidPlayStyle($profile.playStyle) ? $profile.playStyle : '',
  );
  const ratingOptions = $derived(ratingSystem ? ratingOptionsFor(ratingSystem) : []);

  $effect(() => {
    if (!profileDirty && $profile) {
      name = $profile.name;
      playStyle = normalizePlayStyle($profile.playStyle);
      const sys = normalizeRatingSystem($profile.ratingSystem);
      const val = normalizeSkillRating(sys, $profile.skillRating);
      ratingSystem = val && sys ? sys : '';
      skillRating = val;
    }
  });

  $effect(() => {
    if (!limitsDirty) draft = structuredClone($limits);
  });

  function selectRatingSystem(next: RatingSystem | '') {
    if (ratingSystem === next) return;
    ratingSystem = next;
    skillRating =
      next && next === $profile?.ratingSystem
        ? normalizeSkillRating(next, $profile.skillRating)
        : '';
    profileDirty = true;
  }

  function savePlayerProfile(e: Event) {
    e.preventDefault();
    if (!name.trim()) return;
    const validStyle = normalizePlayStyle(playStyle);
    const validSystem = normalizeRatingSystem(ratingSystem);
    const validRating = normalizeSkillRating(validSystem, skillRating);
    if (validSystem && !validRating) {
      say(`Select your ${validSystem.toUpperCase()} level or choose None`);
      return;
    }
    saveProfile({
      name: name.trim(),
      playStyle: validStyle,
      ratingSystem: validRating ? validSystem : null,
      skillRating: validRating,
    });
    profileDirty = false;
    say('Profile updated');
  }

  function changeSharing(enabled: boolean) {
    if (isSharing === enabled) return;
    setShareSetup(enabled);
    say(enabled ? 'Setup shared on the Players tab' : 'Setup removed from the Players tab');
  }

  function changeUnit(u: Unit) {
    if ($profile?.unit === u) return;
    setUnit(u);
    say(`Tension unit set to ${u}`);
  }

  function changeTheme(t: Theme) {
    if (activeTheme === t) return;
    setTheme(t);
    const label = t === 'system' ? 'System' : t === 'light' ? 'Light' : 'Dark';
    say(`Theme set to ${label}`);
  }

  function saveLimits(e: Event) {
    e.preventDefault();
    const custom: Partial<Limits> = {};
    for (const t of STRING_TYPES) {
      const l = draft[t.value];
      const d = DEFAULT_LIMITS[t.value];
      const hours = Number(l.hours);
      const days = Number(l.days);
      if (!(hours > 0 && days > 0)) return say('Hours and days must be above 0');
      if (hours !== d.hours || days !== d.days) custom[t.value] = { hours, days };
    }
    saveProfile({ customLimits: custom });
    limitsDirty = false;
    say('Restring limits saved');
  }

  function resetLimits() {
    draft = structuredClone(DEFAULT_LIMITS);
    limitsDirty = false;
    saveProfile({ customLimits: {} });
    say('Limits reset to defaults');
  }

  function exportJson() {
    const content = buildJsonExport($profile, $racquets, $stringJobs, $sessions);
    downloadTextFile(`restring-backup-${exportStamp()}.json`, content, 'application/json;charset=utf-8');
    say('Backup exported (JSON)');
  }

  function exportStringsCsv() {
    const content = buildStringJobsCsv($racquets, $stringJobs);
    downloadTextFile(`restring-strings-${exportStamp()}.csv`, content, 'text/csv;charset=utf-8');
    say('String history exported (CSV)');
  }

  function exportSessionsCsv() {
    const content = buildSessionsCsv($racquets, $stringJobs, $sessions);
    downloadTextFile(`restring-sessions-${exportStamp()}.csv`, content, 'text/csv;charset=utf-8');
    say('Playtime log exported (CSV)');
  }

  async function logout() {
    if (!confirm('Log out? You will need to sign in again on this device.')) return;
    await logOut();
    go('/login', true);
  }
</script>

<main class="page with-nav has-banner">
  <header class="banner">
    <p class="eyebrow">Configuration</p>
    <h1>Settings</h1>
    <div class="banner-strip">
      <span class="banner-stat">{$profile?.email ?? ''}</span>
    </div>
  </header>

  <form class="card" onsubmit={savePlayerProfile}>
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
        Previous style “{legacyPlayStyle}” is outside the preset list. Pick one from the dropdown to replace it.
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
        <p class="field-hint">
          {ratingSystem === 'ntrp'
            ? 'Self-rated scale (1.5–7.0), widely used in recreational & club play.'
            : 'Match-based global rating (1.0–16.0), used in leagues & tournaments.'}
        </p>
      {/if}
    </div>

    <button class="primary block" style="margin-top:0.9rem">Save profile</button>
  </form>

  <section class="card">
    <h2>Community sharing</h2>
    <p class="muted" style="font-size:0.84rem;margin-bottom:0.75rem">
      Let other signed-in players view your display name, play style, skill rating, racquets, active strings, tension, gauge, and string notes on the Players tab. Your email, playtime, string history, and costs are never shared.
    </p>
    <div class="segment" role="group" aria-label="Share setup on Players tab">
      <button type="button" class:on={!isSharing} onclick={() => changeSharing(false)}>
        Private
      </button>
      <button type="button" class:on={isSharing} onclick={() => changeSharing(true)}>
        Shared
      </button>
    </div>
    {#if isSharing}
      <div class="share-status">
        <span class="dot good"></span>
        <span class="grow">
          Visible on Players · {$racquets.length} {$racquets.length === 1 ? 'racquet' : 'racquets'} synced
        </span>
        <a href="#/players" style="font-weight:700;white-space:nowrap">View →</a>
      </div>
    {/if}
  </section>

  <section class="card">
    <h2>Appearance</h2>
    <div class="segment cols-3" role="group" aria-label="Color theme">
      {#each [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']] as const as [val, label] (val)}
        <button type="button" class:on={activeTheme === val} onclick={() => changeTheme(val)}>
          {label}
        </button>
      {/each}
    </div>
  </section>

  <section class="card">
    <h2>Tension unit</h2>
    <div class="segment" role="group" aria-label="Tension unit">
      {#each ['kg', 'lb'] as const as u (u)}
        <button type="button" class:on={$profile?.unit === u} onclick={() => changeUnit(u)}>
          {u === 'kg' ? 'Kilograms (kg)' : 'Pounds (lb)'}
        </button>
      {/each}
    </div>
  </section>

  <form class="card" onsubmit={saveLimits}>
    <h2>Restring thresholds</h2>
    <p class="muted" style="font-size:0.84rem;margin-bottom:0.65rem">
      Restring is triggered when either limit is reached. Hybrids follow the stricter of mains and crosses.
    </p>

    {#each STRING_TYPES as t (t.value)}
      <div class="limit-row">
        <div class="limit-name">
          <span>{t.label}</span>
          <span class="tag outline">{t.short}</span>
        </div>
        <div class="row">
          <label class="grow" style="margin-top:0.2rem">
            Max hours
            <input
              type="number"
              inputmode="decimal"
              min="1"
              step="any"
              bind:value={draft[t.value as StringType].hours}
              oninput={() => (limitsDirty = true)}
            />
          </label>
          <label class="grow" style="margin-top:0.2rem">
            Max days
            <input
              type="number"
              inputmode="numeric"
              min="1"
              step="1"
              bind:value={draft[t.value as StringType].days}
              oninput={() => (limitsDirty = true)}
            />
          </label>
        </div>
      </div>
    {/each}

    <div class="row" style="margin-top:1rem">
      <button class="primary grow">Save limits</button>
      <button type="button" class="subtle grow" onclick={resetLimits}>Reset defaults</button>
    </div>
  </form>

  {#if showAdmin}
    <section class="card">
      <h2>Admin</h2>
      <p class="muted" style="font-size:0.84rem;margin-bottom:0.75rem">
        Manage all users, edit their profiles, racquets, and active string setups.
      </p>
      <a class="btn primary block" href="#/admin">Manage users</a>
    </section>
  {/if}

  <section class="card">
    <h2>Export data</h2>
    <p class="muted" style="font-size:0.84rem;margin-bottom:0.75rem">
      Download a local copy of your racquets, string history, and playtime entries.
    </p>
    <div class="stack">
      <button type="button" class="subtle block" onclick={exportJson}>
        Full backup (JSON)
      </button>
      <div class="row">
        <button
          type="button"
          class="subtle sm grow"
          disabled={$stringJobs.length === 0}
          onclick={exportStringsCsv}
        >
          Strings CSV ({$stringJobs.length})
        </button>
        <button
          type="button"
          class="subtle sm grow"
          disabled={$sessions.length === 0}
          onclick={exportSessionsCsv}
        >
          Playtime CSV ({$sessions.length})
        </button>
      </div>
    </div>
  </section>

  <button type="button" class="danger block" onclick={logout}>Log out</button>
  <p class="app-version">Restring v{APP_VERSION}</p>
</main>
