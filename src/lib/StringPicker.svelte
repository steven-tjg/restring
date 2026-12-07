<script lang="ts">
  import { stringBrands, stringModelsByType, stringTypeOf, withCurrent } from './catalog';
  import { typeInfo } from './stringTypes';
  import type { Limits } from './types';

  let {
    title,
    brand = $bindable(''),
    model = $bindable(''),
    limits,
  }: { title: string; brand: string; model: string; limits: Limits } = $props();

  const brandOptions = $derived(withCurrent(stringBrands(), brand));
  const groups = $derived(stringModelsByType(brand));
  const hasSavedExtraModel = $derived(
    Boolean(model && !groups.some((g) => g.models.some((m) => m.model === model))),
  );
  const type = $derived(stringTypeOf(brand, model));
</script>

<h2>{title}</h2>
<label>
  Brand
  <select bind:value={brand} onchange={() => (model = '')} required>
    <option value="" disabled>Select brand</option>
    {#each brandOptions as b (b)}<option value={b}>{b}</option>{/each}
  </select>
</label>
<label>
  Model
  <select bind:value={model} disabled={!brand} required>
    <option value="" disabled>{brand ? 'Select model' : 'Select brand first'}</option>
    {#if hasSavedExtraModel}
      <option value={model}>{model}</option>
    {/if}
    {#each groups as g (g.type)}
      <optgroup label={g.label}>
        {#each g.models as m (m.model)}
          <option value={m.model}>{m.model}</option>
        {/each}
      </optgroup>
    {/each}
  </select>
</label>
{#if type}
  <span class="typechip">
    <span class="dot optic"></span>
    {typeInfo(type).label} · {limits[type].hours} h / {limits[type].days} d
  </span>
{/if}
