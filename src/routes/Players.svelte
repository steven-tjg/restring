<script lang="ts">
  import { isAdmin } from '../lib/admin';
  import { user } from '../lib/auth';
  import { racquetNickname, racquetTitle } from '../lib/catalog';
  import {
    canPrefillSetup,
    collectRacquetBrands,
    filterPlayers,
    formatTensionInUnit,
    pendingSetupPrefill,
    playerInitials,
    publicStringLabel,
    publicStringNames,
    type CommunityStringFilter,
  } from '../lib/community';
  import {
    clock,
    playersError,
    playersReady,
    profile,
    publicPlayers,
    racquets,
    say,
    startPlayersSync,
    stopPlayersSync,
    stringJobs,
  } from '../lib/db';
  import { formatSkillRating } from '../lib/profileOptions';
  import { formatGauge, formatRelativeDay, formatTension, toDateStr } from '../lib/restring';
  import { go } from '../lib/router';
  import type { PublicStringSetup, Unit } from '../lib/types';

  const STRING_FILTERS: Array<{ value: CommunityStringFilter; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'poly', label: 'Poly' },
    { value: 'multi', label: 'Multi' },
    { value: 'syngut', label: 'Syn Gut' },
    { value: 'natural', label: 'Natural' },
    { value: 'hybrid', label: 'Hybrid' },
  ];

  let searchQuery = $state('');
  let stringFilter = $state<CommunityStringFilter>('all');
  let brandFilter = $state('');
  let openPickerKey = $state<string | null>(null);

  $effect(() => {
    startPlayersSync();
    return () => stopPlayersSync();
  });

  const viewerUnit = $derived<Unit>($profile?.unit ?? 'lb');
  const adminMode = $derived(isAdmin($user?.uid));
  const brands = $derived(collectRacquetBrands($publicPlayers));

  // Clear brand filter if that brand is no longer present in the feed.
  $effect(() => {
    if (brandFilter && !brands.includes(brandFilter)) brandFilter = '';
  });

  const hasFilters = $derived(
    Boolean(searchQuery.trim() || stringFilter !== 'all' || brandFilter),
  );

  const visiblePlayers = $derived(
    filterPlayers($publicPlayers, {
      query: searchQuery,
      stringFilter,
      brandFilter,
    }),
  );

  const totalStrungSetups = $derived(
    $publicPlayers.reduce(
      (sum, p) => sum + p.racquets.filter((r) => Boolean(r.string)).length,
      0,
    ),
  );

  // Put unstrung racquets first in the "Try this setup" picker.
  const myRacquetsForPicker = $derived.by(() =>
    $racquets
      .map((r) => {
        const hasActive = $stringJobs.some(
          (j) => j.id === r.activeStringJobId && j.status === 'active',
        );
        return { r, hasActive };
      })
      .sort((a, b) => Number(a.hasActive) - Number(b.hasActive)),
  );

  function clearFilters() {
    searchQuery = '';
    stringFilter = 'all';
    brandFilter = '';
  }

  function launchPrefill(playerName: string, setup: PublicStringSetup, racquetId: string) {
    pendingSetupPrefill.set({ playerName, setup });
    openPickerKey = null;
    go(`/racquet/${racquetId}/string?prefill=player`);
  }

  function onTrySetup(playerId: string, playerName: string, racquetId: string, setup: PublicStringSetup) {
    if ($racquets.length === 0) {
      say('Add a racquet first to try this setup.', {
        label: 'Add racquet',
        run: () => go('/racquet/new'),
      });
      return;
    }
    if ($racquets.length === 1) {
      launchPrefill(playerName, setup, $racquets[0].id);
      return;
    }
    const key = `${playerId}:${racquetId}`;
    openPickerKey = openPickerKey === key ? null : key;
  }

  function formatUpdated(updatedAt: number, now: Date): string {
    if (!updatedAt) return '';
    return formatRelativeDay(toDateStr(new Date(updatedAt)), now);
  }
</script>

<main class="page with-nav has-banner">
  <header class="banner">
    <div class="row between start">
      <div class="grow">
        <p class="eyebrow">Community</p>
        <h1>Players</h1>
      </div>
      {#if $profile?.shareSetup}
        <a class="banner-btn" href="#/settings">
          <span class="dot good"></span>Sharing
        </a>
      {:else}
        <a class="banner-btn optic" href="#/settings">Share setup</a>
      {/if}
    </div>

    <div class="banner-strip">
      {#if !$playersReady}
        <span class="banner-stat">Loading player setups…</span>
      {:else if $publicPlayers.length === 0}
        <span class="banner-stat">No shared setups yet. Be the first in Settings.</span>
      {:else}
        <span class="banner-stat"><strong>{$publicPlayers.length}</strong> {$publicPlayers.length === 1 ? 'player' : 'players'}</span>
        <span class="banner-stat"><strong>{totalStrungSetups}</strong> {totalStrungSetups === 1 ? 'strung setup' : 'strung setups'}</span>
        <span class="banner-stat" style="margin-left:auto">Tension in <strong>{viewerUnit}</strong></span>
      {/if}
    </div>
  </header>

  {#if $playersError}
    <section class="card">
      <p class="error" style="margin-top:0">{$playersError}</p>
    </section>
  {:else if !$playersReady}
    <section class="card">
      <p class="muted">Loading community setups…</p>
    </section>
  {:else if $publicPlayers.length === 0}
    <section class="card">
      <p class="eyebrow-label">Community setups</p>
      <h3 style="margin-top:0.25rem">No players sharing yet</h3>
      <p class="muted" style="margin-top:0.35rem">
        Turn on Community sharing in Settings to display your racquets, active strings, tension, skill rating, and play style for other players to explore.
      </p>
      <a class="btn primary block" style="margin-top:1rem" href="#/settings">Open sharing settings</a>
    </section>
  {:else}
    {#if !$profile?.shareSetup}
      <div class="notice">
        <div class="grow">
          <div style="font-weight:600">Want to share your setup too?</div>
          <div class="muted" style="font-size:0.8rem">Opt in anytime from Settings. Email and playtime stay private.</div>
        </div>
        <a class="link" href="#/settings" style="white-space:nowrap;font-weight:700">Share</a>
      </div>
    {/if}

    <div class="players-controls">
      <div class="search-field">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          aria-label="Search players, ratings, racquets, or strings"
          placeholder="Search player, rating, racquet, or string…"
          bind:value={searchQuery}
        />
        {#if searchQuery}
          <button
            type="button"
            class="search-clear"
            aria-label="Clear search"
            onclick={() => (searchQuery = '')}
          >
            ×
          </button>
        {/if}
      </div>

      <div class="filter-rail" role="group" aria-label="Filter by string type">
        {#each STRING_FILTERS as f (f.value)}
          <button
            type="button"
            class="pill-btn"
            class:on={stringFilter === f.value}
            onclick={() => (stringFilter = f.value)}
          >
            {f.label}
          </button>
        {/each}
      </div>

      {#if brands.length > 1}
        <select aria-label="Filter by racquet brand" bind:value={brandFilter}>
          <option value="">All racquet brands</option>
          {#each brands as b (b)}
            <option value={b}>{b}</option>
          {/each}
        </select>
      {/if}
    </div>

    {#if hasFilters}
      <div class="home-toolbar">
        <span class="eyebrow-label">
          Showing {visiblePlayers.length} of {$publicPlayers.length} {$publicPlayers.length === 1 ? 'player' : 'players'}
        </span>
        <button type="button" class="link" style="min-height:44px;padding:0 0.35rem" onclick={clearFilters}>
          Clear filters
        </button>
      </div>
    {/if}

    {#if visiblePlayers.length === 0}
      <section class="card">
        <h3>No matching setups</h3>
        <p class="muted" style="margin-top:0.3rem">
          Try a different search term or clear your active filters.
        </p>
        <button type="button" class="subtle block" style="margin-top:0.85rem" onclick={clearFilters}>
          Reset filters
        </button>
      </section>
    {:else}
      {#each visiblePlayers as player (player.id)}
        {@const isMe = player.id === $user?.uid}
        {@const updatedLabel = formatUpdated(player.updatedAt, $clock)}
        {@const ratingLabel = formatSkillRating(player.ratingSystem, player.skillRating)}
        <section class="card player-card">
          <div class="player-head">
            <div class="player-avatar" aria-hidden="true">{playerInitials(player.displayName)}</div>
            <div class="grow" style="min-width:0">
              <div class="row" style="gap:0.4rem">
                <h3 class="player-name">{player.displayName}</h3>
                {#if isMe}
                  <span class="tag outline">You</span>
                {/if}
              </div>
              {#if ratingLabel || player.playStyle}
                <div class="player-meta">
                  {#if ratingLabel}
                    <span class="player-rating">{ratingLabel}</span>
                  {/if}
                  {#if player.playStyle}
                    <span class="player-style">{player.playStyle}</span>
                  {/if}
                </div>
              {/if}
            </div>
            {#if adminMode}
              <a class="btn subtle sm" href="#/admin/user/{player.id}">Edit</a>
            {:else if updatedLabel}
              <span class="player-updated mono">{updatedLabel}</span>
            {/if}
          </div>

          {#if player.racquets.length === 0}
            <div class="player-setup muted" style="font-size:0.86rem">
              No racquets listed yet.
            </div>
          {:else}
            <div class="player-setups">
              {#each player.racquets as r (r.id)}
                {@const pickerKey = `${player.id}:${r.id}`}
                {@const nick = racquetNickname(r)}
                <div class="player-setup">
                  <div class="row between start" style="gap:0.5rem">
                    <div class="grow" style="min-width:0">
                      <div class="player-racquet">{racquetTitle(r)}</div>
                      {#if nick}
                        <div class="bag-nick">{nick}</div>
                      {/if}
                    </div>
                    {#if !r.string}
                      <span class="tag neutral">Unstrung</span>
                    {/if}
                  </div>

                  {#if r.string}
                    {@const names = publicStringNames(r.string)}
                    {@const hasTension = Boolean(r.string.tensionMain || r.string.tensionCross)}
                    {@const convertedTension = formatTensionInUnit(r.string, viewerUnit)}
                    {@const isConverted = hasTension && r.string.unit !== viewerUnit}
                    <div class="player-string-name">
                      {names.mains}{#if r.string.setup === 'hybrid'} / {names.crosses}{/if}
                    </div>
                    <div class="tl-specs">
                      <span class="spec-pill">{publicStringLabel(r.string)}</span>
                      {#if hasTension}
                        <span class="spec-pill">
                          {convertedTension}{#if isConverted}<span class="muted"> ({formatTension(r.string)})</span>{/if}
                        </span>
                      {/if}
                      {#if formatGauge(r.string) !== '–'}
                        <span class="spec-pill">{formatGauge(r.string)}</span>
                      {/if}
                    </div>
                    {#if r.string.notes}
                      <p class="player-note">“{r.string.notes}”</p>
                    {/if}
                    {#if canPrefillSetup(r.string)}
                      <div class="player-setup-actions">
                        <button
                          type="button"
                          class="subtle sm"
                          onclick={() => onTrySetup(player.id, player.displayName, r.id, r.string!)}
                        >
                          {openPickerKey === pickerKey ? 'Cancel' : 'Try this setup'}
                        </button>
                      </div>
                      {#if openPickerKey === pickerKey}
                        <div class="try-picker">
                          <div class="eyebrow-label" style="margin-bottom:0.4rem">Install on which racquet?</div>
                          <div class="stack" style="gap:0.4rem">
                            {#each myRacquetsForPicker as item (item.r.id)}
                              <button
                                type="button"
                                class="try-option"
                                onclick={() => launchPrefill(player.displayName, r.string!, item.r.id)}
                              >
                                <span class="grow" style="text-align:left;font-weight:600">{racquetTitle(item.r)}</span>
                                <span class="tag" class:neutral={!item.hasActive} class:outline={item.hasActive}>
                                  {item.hasActive ? 'Strung · Cut first' : 'Unstrung'}
                                </span>
                              </button>
                            {/each}
                          </div>
                        </div>
                      {/if}
                    {/if}
                  {/if}
                </div>
              {/each}
            </div>
          {/if}
        </section>
      {/each}
    {/if}
  {/if}
</main>
