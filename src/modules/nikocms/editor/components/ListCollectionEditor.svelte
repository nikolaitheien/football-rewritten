<script lang="ts">
  import type { FieldDef } from "../../content/models";
  import { defaultItemValue, itemLabel } from "../utils";
  import FieldsetFields from "./FieldsetFields.svelte";

  interface Props {
    fields: Record<string, FieldDef>;
    itemLabelField?: string;
    items: Record<string, unknown>[];
    disabled: boolean;
    onChange: (items: Record<string, unknown>[]) => void;
    onCommit: () => void;
  }

  let { fields, itemLabelField, items, disabled, onChange, onCommit }: Props = $props();
  let dragIndex = $state<number | undefined>();

  function updateItem(index: number, next: Record<string, unknown>) {
    const nextItems = [...items];
    nextItems[index] = next;
    onChange(nextItems);
  }

  function addItem() {
    onChange([...items, defaultItemValue(fields)]);
    onCommit();
  }

  function removeItem(index: number) {
    if (!window.confirm(`Remove "${itemLabel(items[index], index, itemLabelField)}"?`)) return;
    onChange(items.filter((_, i) => i !== index));
    onCommit();
  }

  function onDragStart(index: number) {
    dragIndex = index;
  }

  function onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  function onDrop(index: number) {
    if (dragIndex === undefined || dragIndex === index) {
      dragIndex = undefined;
      return;
    }

    const nextItems = [...items];
    const [moved] = nextItems.splice(dragIndex, 1);
    nextItems.splice(index, 0, moved);
    onChange(nextItems);
    onCommit();
    dragIndex = undefined;
  }
</script>

<div class="space-y-3">
  {#if items.length === 0}
    <div class="rounded-lg border border-dashed border-white/10 px-4 py-6 text-center">
      <p class="text-sm text-stone-300">No items in the draft yet.</p>
    </div>
  {:else}
    {#each items as item, index (index)}
      <fieldset
        ondragover={onDragOver}
        ondrop={() => onDrop(index)}
        class="rounded-lg border border-white/10 bg-stone-950/40"
        class:opacity-50={dragIndex === index}
      >
        <details>
          <summary class="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] list-none items-center gap-2 px-3 py-2.5">
            <span class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
              <span
                draggable="true"
                ondragstart={() => onDragStart(index)}
                class="cursor-grab text-stone-500"
                aria-hidden="true"
              >⠿</span>
              <span class="truncate text-sm text-white" title={itemLabel(item, index, itemLabelField)}>{itemLabel(item, index, itemLabelField)}</span>
            </span>
            <button
              type="button"
              class="shrink-0 rounded border border-white/10 px-2 py-1 text-xs text-red-300 hover:border-red-300/40 hover:bg-red-300/10"
              {disabled}
              onclick={(event) => {
                event.preventDefault();
                removeItem(index);
              }}
            >
              Remove
            </button>
          </summary>
          <div class="border-t border-white/10 px-3 py-3">
            <FieldsetFields {fields} value={item} {disabled} onChange={(next) => updateItem(index, next)} {onCommit} />
          </div>
        </details>
      </fieldset>
    {/each}
  {/if}

  <button
    type="button"
    class="w-full rounded-lg border border-dashed border-brand-400/30 px-4 py-3 text-sm font-medium text-brand-200 transition hover:border-brand-400/60 hover:bg-brand-400/5 disabled:cursor-not-allowed disabled:opacity-50"
    {disabled}
    onclick={addItem}
  >
    Add item
  </button>
</div>
