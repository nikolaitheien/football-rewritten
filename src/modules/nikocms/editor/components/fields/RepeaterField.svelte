<script lang="ts">
  import type { FieldDef } from "../../../content/models";
  import { defaultFieldValue } from "../../utils";
  import FieldInput from "../FieldInput.svelte";

  interface Props {
    field: FieldDef;
    value: unknown[];
    disabled: boolean;
    onChange: (value: unknown[]) => void;
    onCommit: () => void;
  }

  let { field, value, disabled, onChange, onCommit }: Props = $props();
  let items = $derived(value ?? []);

  function updateItem(index: number, next: unknown) {
    const nextItems = [...items];
    nextItems[index] = next;
    onChange(nextItems);
  }

  function addItem() {
    if (!field.itemField) return;
    onChange([...items, defaultFieldValue(field.itemField)]);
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

  <div class="mt-1.5 space-y-1.5">
    {#each items as item, index (index)}
      <div class="flex items-start gap-2">
        <div class="min-w-0 flex-1">
          {#if field.itemField}
            <FieldInput field={field.itemField} value={item} {disabled} onChange={(next) => updateItem(index, next)} {onCommit} />
          {/if}
        </div>
        <div class="flex shrink-0 flex-col gap-1 pt-1">
          <button type="button" class="rounded border border-[#d0d3d9] bg-white px-1.5 py-0.5 text-xs text-[#3a3d42] disabled:opacity-30" disabled={disabled || index === 0} onclick={() => moveItem(index, -1)} aria-label="Move up">↑</button>
          <button type="button" class="rounded border border-[#d0d3d9] bg-white px-1.5 py-0.5 text-xs text-[#3a3d42] disabled:opacity-30" disabled={disabled || index === items.length - 1} onclick={() => moveItem(index, 1)} aria-label="Move down">↓</button>
          <button type="button" class="rounded border border-[#d0d3d9] bg-white px-1.5 py-0.5 text-xs text-[#b42318]" {disabled} onclick={() => removeItem(index)} aria-label="Remove">×</button>
        </div>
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
