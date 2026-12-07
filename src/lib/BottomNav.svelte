<script lang="ts">
  import { match, path as hashPath } from './router';

  const name = $derived(match($hashPath).name);
  const racquetsOn = $derived(name === 'home' || name === 'racquet');
  const playersOn = $derived(name === 'players');
  const settingsOn = $derived(name === 'settings');
</script>

<nav class="nav" aria-label="Main">
  <a href="#/" class:on={racquetsOn} aria-current={racquetsOn ? 'page' : undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5" />
    </svg>
    <span>Home</span>
  </a>
  <a href="#/players" class:on={playersOn} aria-current={playersOn ? 'page' : undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.2 19.5a5.8 5.8 0 0 1 11.6 0" />
      <circle cx="16.8" cy="9.5" r="2.5" />
      <path d="M16.5 14.3a4.6 4.6 0 0 1 4.5 5.2" />
    </svg>
    <span>Players</span>
  </a>
  <a href="#/settings" class:on={settingsOn} aria-current={settingsOn ? 'page' : undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <rect x="13" y="5" width="4" height="4" rx="1" />
      <rect x="7" y="15" width="4" height="4" rx="1" />
    </svg>
    <span>Settings</span>
  </a>
</nav>
