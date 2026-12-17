<script lang="ts">
  import {
    stringBrandsForType,
    stringGauges,
    stringModelsForType,
    stringTypeOf,
    withCurrent,
  } from './catalog';
  import { STRING_TYPES, typeInfo } from './stringTypes';
  import type { Limits, StringType } from './types';

  let {
    title,
    brand = $bindable(''),
    model = $bindable(''),
    gauge = $bindable(''),
    limits,
  }: { title: string; brand: string; model: string; gauge?: string; limits: Limits } = $props();

  let category = $state<StringType | ''>('');
  let prevSelection = '';

  // Sync category when brand/model are prefilled (edit, copy, player setup) or cleared externally.
  $effect(() => {
    const key = `${brand}\0${model}`;
    const inferred = stringTypeOf(brand, model);
    if (inferred) {
      category = inferred;
    } else if (!brand && !model && prevSelection && prevSelection !== '\0') {
      category = '';
    }
    prevSelection = key;
  });

  const brandOptions = $derived(withCurrent(stringBrandsForType(category), brand));
  const models = $derived(stringModelsForType(brand, category));
  const hasSavedExtraModel = $derived(
    Boolean(model && !models.some((m) => m.model === model)),
  );
  const catalogGauges = $derived(stringGauges(brand, model));
  const gaugeOptions = $derived(withCurrent(catalogGauges, gauge));
  const activeType = $derived(stringTypeOf(brand, model) ?? (category || null));

  function onCategoryChange() {
    if (brand && !stringBrandsForType(category).includes(brand)) {
      brand = '';
    }
    model = '';
    gauge = '';
  }

  function onBrandChange() {
    model = '';
    gauge = '';
  }

  function onModelChange() {
    const available = stringGauges(brand, model);
    if (available.length === 1) {
      gauge = available[0];
    } else if (gauge && !available.includes(gauge)) {
      gauge = '';
    }
  }
</script>

<h2>{title}</h2>
<label>
  Category
  <select bind:value={category} onchange={onCategoryChange} required={!brand}>
    <option value="" disabled>Select category</option>
    {#each STRING_TYPES as t (t.value)}
      <option value={t.value}>{t.label}</option>
    {/each}
  </select>
</label>
<label>
  Brand
  <select bind:value={brand} onchange={onBrandChange} disabled={!category && !brand} required>
    <option value="" disabled>{category ? 'Select brand' : 'Select category first'}</option>
    {#each brandOptions as b (b)}<option value={b}>{b}</option>{/each}
  </select>
</label>
<label>
  Model
  <select bind:value={model} onchange={onModelChange} disabled={!brand} required>
    <option value="" disabled>{brand ? 'Select model' : 'Select brand first'}</option>
    {#if hasSavedExtraModel}
      <option value={model}>{model}</option>
    {/if}
    {#each models as m (m.model)}
      <option value={m.model}>{m.model}</option>
    {/each}
  </select>
</label>
<label>
  Gauge
  <select bind:value={gauge} disabled={!model}>
    <option value="">{model ? 'Select gauge (optional)' : 'Select model first'}</option>
    {#each gaugeOptions as g (g)}<option value={g}>{g}</option>{/each}
  </select>
</label>
{#if activeType}
  <span class="typechip">
    <span class="dot optic"></span>
    {typeInfo(activeType).label} · {limits[activeType].hours} h / {limits[activeType].days} d
  </span>
{/if}
