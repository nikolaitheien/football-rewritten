<script lang="ts">
  import type { FieldDef } from "../../../content/models";
  import { defaultItemValue } from "../../utils";
  import FieldsetFields from "../FieldsetFields.svelte";

  interface Props {
    field: FieldDef;
    value: Record<string, unknown>[];
    disabled: boolean;
    onChange: (value: Record<string, unknown>[]) => void;
    onCommit: () => void;
  }

  let { field, value, disabled, onChange, onCommit }: Props = $props();
  let items = $derived(value ?? []);

  function updateItem(index: number, next: Record<string, unknown>) {
    const nextItems = [...items];
    nextItems[index] = next;
    onChange(nextItems);
  }

  function addItem() {
    if (!field.itemFields) return;
    onChange([...items, defaultItemValue(field.itemFields)]);
    onCommit();
  }

  function removeItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
    onCommit();
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const nextItems = [...items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(target, 0, moved);
    onChange(nextItems);
    onCommit();
  }
</script>

<fieldset class="rounded-lg border border-white/10 bg-stone-950/60 p-3" {disabled}>
  {#if field.label}
    <legend class="px-1 text-xs font-medium text-stone-300">{field.label}</legend>
  {/if}

  <div class="mt-2 space-y-3">
    {#each items as item, index (index)}
      <div class="rounded-lg border border-white/10 p-2">
        <div class="flex items-center justify-between gap-2 pb-2">
          <span class="text-[0.65rem] text-stone-500">Item {index + 1}</span>
          <div class="flex shrink-0 gap-1">
            <button type="button" class="rounded border border-white/10 px-1.5 py-0.5 text-xs text-stone-400 hover:border-white/30 hover:text-white disabled:opacity-30" disabled={disabled || index === 0} onclick={() => moveItem(index, -1)} aria-label="Move up">↑</button>
            <button type="button" class="rounded border border-white/10 px-1.5 py-0.5 text-xs text-stone-400 hover:border-white/30 hover:text-white disabled:opacity-30" disabled={disabled || index === items.length - 1} onclick={() => moveItem(index, 1)} aria-label="Move down">↓</button>
            <button type="button" class="rounded border border-white/10 px-1.5 py-0.5 text-xs text-red-300 hover:border-red-300/40 hover:bg-red-300/10" {disabled} onclick={() => removeItem(index)} aria-label="Remove">×</button>
          </div>
        </div>
        {#if field.itemFields}
          <FieldsetFields fields={field.itemFields} value={item} {disabled} onChange={(next) => updateItem(index, next)} {onCommit} />
        {/if}
      </div>
    {/each}

    <button
      type="button"
      class="w-full rounded-lg border border-dashed border-brand-400/30 px-3 py-2 text-xs font-medium text-brand-200 transition hover:border-brand-400/60 hover:bg-brand-400/5 disabled:cursor-not-allowed disabled:opacity-50"
      {disabled}
      onclick={addItem}
    >
      Add
    </button>
  </div>
</fieldset>
