<script lang="ts">
  import { isAdmin } from '../lib/admin';
  import { subscribeAllUsers, type AdminUserSummary } from '../lib/adminDb';
  import { user } from '../lib/auth';
  import { playerInitials } from '../lib/community';
  import { formatSkillRating } from '../lib/profileOptions';
  import { back, go } from '../lib/router';

  const allowed = $derived(isAdmin($user?.uid));

  let users = $state<AdminUserSummary[]>([]);
  let ready = $state(false);
  let error = $state('');
  let searchQuery = $state('');

  $effect(() => {
    if (!allowed) return;
    error = '';
    const unsub = subscribeAllUsers(
      (list) => {
        users = list;
        ready = true;
      },
      (msg) => {
        error = msg;
        ready = true;
      },
    );
    return () => unsub();
  });

  const filtered = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        u.playStyle.toLowerCase().includes(q),
    );
  });
</script>

<main class="page">
  <div class="topbar">
    <button type="button" class="back-btn" onclick={() => back('/settings')}>‹ Back</button>
    <h1>Admin</h1>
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
      <p class="muted">Loading users…</p>
    </section>
  {:else}
    <div class="players-controls">
      <div class="search-field">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          aria-label="Search users by name, email, or UID"
          placeholder="Search name, email, or UID…"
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
    </div>

    <div class="home-toolbar">
      <span class="eyebrow-label">
        {filtered.length} {filtered.length === 1 ? 'user' : 'users'}
      </span>
    </div>

    {#if filtered.length === 0}
      <section class="card">
        <p class="muted">No users match “{searchQuery}”.</p>
      </section>
    {:else}
      {#each filtered as u (u.id)}
        {@const ratingLabel = formatSkillRating(u.ratingSystem, u.skillRating)}
        {@const isMe = u.id === $user?.uid}
        <section class="card player-card">
          <div class="player-head">
            <div class="player-avatar" aria-hidden="true">{playerInitials(u.name)}</div>
            <div class="grow" style="min-width:0">
              <div class="row" style="gap:0.4rem;flex-wrap:wrap">
                <h3 class="player-name">{u.name}</h3>
                {#if isMe}<span class="tag outline">You</span>{/if}
                <span class="tag" class:neutral={!u.shareSetup}>
                  {u.shareSetup ? 'Shared' : 'Private'}
                </span>
              </div>
              {#if u.email}
                <div class="muted" style="font-size:0.82rem;overflow-wrap:anywhere">{u.email}</div>
              {/if}
              {#if ratingLabel || u.playStyle}
                <div class="player-meta">
                  {#if ratingLabel}<span class="player-rating">{ratingLabel}</span>{/if}
                  {#if u.playStyle}<span class="player-style">{u.playStyle}</span>{/if}
                </div>
              {/if}
              <div class="muted mono" style="font-size:0.72rem;margin-top:0.2rem;overflow-wrap:anywhere">
                {u.id}
              </div>
            </div>
            <a class="btn subtle sm" href="#/admin/user/{u.id}">Edit</a>
          </div>
        </section>
      {/each}
    {/if}
  {/if}
</main>
