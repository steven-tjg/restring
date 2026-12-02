<script lang="ts">
  import { logOut } from '../lib/auth';
  import { limits, profile, saveProfile, say, setUnit } from '../lib/db';
  import { go } from '../lib/router';
  import { DEFAULT_LIMITS, STRING_TYPES } from '../lib/stringTypes';
  import type { Limits, StringType, Unit } from '../lib/types';

  let name = $state($profile?.name ?? '');
  let draft = $state<Limits>(structuredClone($limits));

  function saveName(e: Event) {
    e.preventDefault();
    if (!name.trim()) return;
    saveProfile({ name: name.trim() });
    say('Profile updated');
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
    say('Restring limits saved');
  }

  function resetLimits() {
    draft = structuredClone(DEFAULT_LIMITS);
    saveProfile({ customLimits: {} });
    say('Limits reset to defaults');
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

  <form class="card" onsubmit={saveName}>
    <h2>Player profile</h2>
    <label>Display name<input bind:value={name} required /></label>
    <button class="primary block" style="margin-top:0.9rem">Save name</button>
  </form>

  <section class="card">
    <h2>Tension unit</h2>
    <div class="segment" role="group" aria-label="Tension unit">
      {#each ['kg', 'lb'] as const as u (u)}
        <button type="button" class:on={$profile?.unit === u} onclick={() => setUnit(u as Unit)}>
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
            <input type="number" inputmode="decimal" min="1" step="any" bind:value={draft[t.value as StringType].hours} />
          </label>
          <label class="grow" style="margin-top:0.2rem">
            Max days
            <input type="number" inputmode="numeric" min="1" step="1" bind:value={draft[t.value as StringType].days} />
          </label>
        </div>
      </div>
    {/each}

    <div class="row" style="margin-top:1rem">
      <button class="primary grow">Save limits</button>
      <button type="button" class="subtle grow" onclick={resetLimits}>Reset defaults</button>
    </div>
  </form>

  <button type="button" class="danger block" onclick={logout}>Log out</button>
</main>
