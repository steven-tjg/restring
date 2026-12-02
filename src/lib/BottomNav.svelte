<script lang="ts">
  import { match, path as hashPath } from './router';

  const name = $derived(match($hashPath).name);
  const racquetsOn = $derived(name === 'home' || name === 'racquet');
  const settingsOn = $derived(name === 'settings');
</script>

<nav class="nav" aria-label="Main">
  <a href="#/" class:on={racquetsOn} aria-current={racquetsOn ? 'page' : undefined}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <ellipse cx="10" cy="9.5" rx="6" ry="7.2" />
      <path d="M14.6 14.2L20.5 20.1" stroke-width="2.2" />
      <path d="M7.5 3.2v12.6M12.5 3.2v12.6M4.4 7.5h11.2M4.4 11.5h11.2" stroke-width="1.15" opacity="0.85" />
    </svg>
    <span>Bag</span>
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
