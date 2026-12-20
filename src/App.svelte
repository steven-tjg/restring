<script lang="ts">
  import { authReady, user } from './lib/auth';
  import BottomNav from './lib/BottomNav.svelte';
  import { dataReady, dismissToast, online, profile, startSync, stopSync, syncError, toast } from './lib/db';
  import { go, match, path as hashPath } from './lib/router';
  import { applyTheme, initTheme } from './lib/theme';
  import Auth from './routes/Auth.svelte';
  import Admin from './routes/Admin.svelte';
  import AdminUser from './routes/AdminUser.svelte';
  import Cut from './routes/Cut.svelte';
  import Home from './routes/Home.svelte';
  import Players from './routes/Players.svelte';
  import Playtime from './routes/Playtime.svelte';
  import RacquetDetail from './routes/RacquetDetail.svelte';
  import RacquetForm from './routes/RacquetForm.svelte';
  import Settings from './routes/Settings.svelte';
  import StringJobForm from './routes/StringJobForm.svelte';

  const m = $derived(match($hashPath));
  const isAuthRoute = $derived(m.name === 'login' || m.name === 'signup');
  // Forms hide the nav so the save button is never covered.
  const showNav = $derived(['home', 'players', 'settings', 'racquet'].includes(m.name));

  initTheme();

  $effect(() => {
    const t = $profile?.theme;
    if (t) applyTheme(t);
  });

  // Reset scroll position when navigating between hash routes.
  $effect(() => {
    $hashPath;
    window.scrollTo(0, 0);
  });

  function runToastAction() {
    const action = $toast?.action;
    dismissToast();
    action?.run();
  }

  let syncedUid: string | null = null;
  $effect(() => {
    const u = $user;
    if (u && u.uid !== syncedUid) {
      syncedUid = u.uid;
      startSync(u.uid, u.displayName ?? '', u.email ?? '');
    } else if (!u && syncedUid) {
      syncedUid = null;
      stopSync();
    }
  });

  // Signed-in users never see login again; signed-out users only see login/signup.
  $effect(() => {
    if (!$authReady) return;
    if ($user && isAuthRoute) go('/', true);
    else if (!$user && !isAuthRoute) go('/login', true);
  });
</script>

{#if !$authReady || ($user && !$dataReady)}
  <div class="splash">
    <div class="splash-mark" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <ellipse cx="10" cy="9.5" rx="6" ry="7.2" />
        <path d="M14.6 14.2L20.5 20.1" stroke-width="2.2" stroke-linecap="round" />
        <path d="M7.5 3.2v12.6M12.5 3.2v12.6M4.4 7.5h11.2M4.4 11.5h11.2" stroke-width="1.15" />
      </svg>
    </div>
    <span>{!$authReady ? 'Restring' : 'Loading…'}</span>
  </div>
{:else if !$user}
  {#if isAuthRoute}
    <Auth mode={m.name === 'signup' ? 'signup' : 'login'} />
  {/if}
{:else}
  {#if !$online}
    <div class="offline-bar" role="status">
      <span class="dot soon"></span>
      <span>Offline · changes are saved on this device</span>
    </div>
  {/if}
  {#if $syncError}
    <div class="page" style="padding-bottom:0"><p class="error card">{$syncError}</p></div>
  {/if}
  {#if m.name === 'home'}
    <Home />
  {:else if m.name === 'players'}
    <Players />
  {:else if m.name === 'settings'}
    <Settings />
  {:else if m.name === 'admin'}
    <Admin />
  {:else if m.name === 'adminUser'}
    <AdminUser uid={m.params.uid} />
  {:else if m.name === 'racquetNew'}
    <RacquetForm />
  {:else if m.name === 'racquet'}
    <RacquetDetail id={m.params.id} />
  {:else if m.name === 'racquetEdit'}
    <RacquetForm id={m.params.id} />
  {:else if m.name === 'stringNew'}
    <StringJobForm racquetId={m.params.id} copyJobId={m.query.copy} prefill={m.query.prefill} />
  {:else if m.name === 'stringEdit'}
    <StringJobForm racquetId={m.params.id} jobId={m.params.jobId} />
  {:else if m.name === 'cut'}
    <Cut racquetId={m.params.id} nextCopy={m.query.nextCopy} nextPrefill={m.query.nextPrefill} />
  {:else if m.name === 'playtime'}
    <Playtime racquetId={m.params.id} />
  {/if}
  {#if showNav}<BottomNav />{/if}
{/if}

{#if $toast}
  <div class="toast" role="status" aria-live="polite">
    <span>{$toast.text}</span>
    {#if $toast.action}
      <button type="button" class="toast-action" onclick={runToastAction}>{$toast.action.label}</button>
    {/if}
  </div>
{/if}
