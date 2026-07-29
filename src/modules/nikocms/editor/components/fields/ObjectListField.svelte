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

<fieldset class="rounded border border-[#d0d3d9] bg-[#f4f5f7] p-2.5" {disabled}>
  {#if field.label}
    <legend class="px-1 text-[10.5px] font-semibold tracking-[0.03em] text-[#6b7076] uppercase">{field.label}</legend>
  {/if}

  <div class="mt-1.5 space-y-2">
    {#each items as item, index (index)}
      <div class="rounded border border-[#d0d3d9] bg-white p-2">
        <div class="flex items-center justify-between gap-2 pb-2">
          <span class="text-[0.65rem] font-semibold tracking-[0.03em] text-[#6b7076] uppercase">Item {index + 1}</span>
          <div class="flex shrink-0 gap-1">
            <button type="button" class="rounded border border-[#d0d3d9] px-1.5 py-0.5 text-xs text-[#3a3d42] disabled:opacity-30" disabled={disabled || index === 0} onclick={() => moveItem(index, -1)} aria-label="Move up">↑</button>
            <button type="button" class="rounded border border-[#d0d3d9] px-1.5 py-0.5 text-xs text-[#3a3d42] disabled:opacity-30" disabled={disabled || index === items.length - 1} onclick={() => moveItem(index, 1)} aria-label="Move down">↓</button>
            <button type="button" class="rounded border border-[#d0d3d9] px-1.5 py-0.5 text-xs text-[#b42318]" {disabled} onclick={() => removeItem(index)} aria-label="Remove">×</button>
          </div>
        </div>
        {#if field.itemFields}
          <FieldsetFields fields={field.itemFields} value={item} {disabled} onChange={(next) => updateItem(index, next)} {onCommit} />
        {/if}
      </div>
    {/each}

    <button
      type="button"
      class="w-full rounded border border-dashed border-[#2f6fed]/40 px-3 py-2 text-xs font-semibold text-[#2f6fed] disabled:cursor-not-allowed disabled:opacity-50"
      {disabled}
      onclick={addItem}
    >
      Add
    </button>
  </div>
</fieldset>
