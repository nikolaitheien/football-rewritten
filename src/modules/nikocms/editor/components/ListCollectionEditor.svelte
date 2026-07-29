<script lang="ts">
  import type { FieldDef } from "../../content/models";
  import { defaultItemValue } from "../utils";
  import FieldsetFields from "./FieldsetFields.svelte";

  interface Props {
    fields: Record<string, FieldDef>;
    itemLabelField?: string;
    /** Human-readable collection name (e.g. "Faq") used to label each item box, e.g. "Faq item 2". */
    collectionTitle: string;
    items: Record<string, unknown>[];
    disabled: boolean;
    onChange: (items: Record<string, unknown>[]) => void;
    onCommit: () => void;
  }

  let { fields, itemLabelField, collectionTitle, items, disabled, onChange, onCommit }: Props = $props();

  let itemEls: (HTMLElement | null)[] = [];
  let itemRects: DOMRect[] = [];
  let dragIndex = $state<number | undefined>();
  let dragOverIndex = $state<number | undefined>();
  let dragOffsetY = $state(0);
  let pointerStartY = 0;

  function contentPreview(item: Record<string, unknown>) {
    const raw = itemLabelField ? item[itemLabelField] : undefined;
    return typeof raw === "string" && raw.trim() ? raw : undefined;
  }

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
    if (!window.confirm(`Remove "${collectionTitle} item ${index + 1}"?`)) return;
    onChange(items.filter((_, i) => i !== index));
    onCommit();
  }

  function slotHeight(index: number) {
    return (itemRects[index]?.height ?? 0) + 8; // + gap between cards
  }

  function onGripPointerDown(event: PointerEvent, index: number) {
    if (disabled) return;
    event.preventDefault();
    event.stopPropagation();

    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);

    itemRects = itemEls.map((el) => el?.getBoundingClientRect() ?? new DOMRect());
    dragIndex = index;
    dragOverIndex = index;
    dragOffsetY = 0;
    pointerStartY = event.clientY;
  }

  function onGripPointerMove(event: PointerEvent) {
    if (dragIndex === undefined) return;

    dragOffsetY = event.clientY - pointerStartY;

    const draggedMidY = (itemRects[dragIndex]?.top ?? 0) + (itemRects[dragIndex]?.height ?? 0) / 2 + dragOffsetY;

    let target = dragIndex;
    for (let i = 0; i < itemRects.length; i++) {
      const rect = itemRects[i];
      if (!rect) continue;
      if (draggedMidY > rect.top + rect.height / 2) target = i;
    }

    dragOverIndex = target;
  }

  function endDrag() {
    if (dragIndex !== undefined && dragOverIndex !== undefined && dragOverIndex !== dragIndex) {
      const nextItems = [...items];
      const [moved] = nextItems.splice(dragIndex, 1);
      nextItems.splice(dragOverIndex, 0, moved);
      onChange(nextItems);
      onCommit();
    }

    dragIndex = undefined;
    dragOverIndex = undefined;
    dragOffsetY = 0;
    itemRects = [];
  }

  function onGripPointerUp() {
    endDrag();
  }

  function onGripPointerCancel() {
    endDrag();
  }

  /** While dragging, shift the other items out of the way of the dragged item's current slot. */
  function shiftFor(index: number) {
    if (dragIndex === undefined || dragOverIndex === undefined || index === dragIndex) return 0;

    if (dragIndex < dragOverIndex && index > dragIndex && index <= dragOverIndex) {
      return -slotHeight(index);
    }

    if (dragIndex > dragOverIndex && index < dragIndex && index >= dragOverIndex) {
      return slotHeight(index);
    }

    return 0;
  }
</script>

<div class="space-y-2">
  {#if items.length === 0}
    <div class="rounded border border-dashed border-[#d0d3d9] bg-white px-4 py-6 text-center">
      <p class="text-[12.5px] text-[#6b7076]">No items in the draft yet.</p>
    </div>
  {:else}
    {#each items as item, index (index)}
      {@const isDragging = dragIndex === index}
      <div
        bind:this={itemEls[index]}
        class="rounded border border-[#d0d3d9] bg-white {isDragging ? 'relative z-10 shadow-[0_8px_20px_rgba(0,0,0,0.18)]' : 'transition-transform duration-150'}"
        style={isDragging ? `transform: translateY(${dragOffsetY}px)` : `transform: translateY(${shiftFor(index)}px)`}
      >
        <details>
          <summary class="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] list-none items-center gap-2 px-3 py-2.5">
            <span class="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
              <span
                onpointerdown={(event) => onGripPointerDown(event, index)}
                onpointermove={onGripPointerMove}
                onpointerup={onGripPointerUp}
                onpointercancel={onGripPointerCancel}
                class="touch-none cursor-grab text-[#9aa0a8] select-none"
                aria-hidden="true"
              >⠿</span>
              <span class="min-w-0">
                <div class="text-[11px] font-bold tracking-[0.03em] text-[#6b7076] uppercase">{collectionTitle} item {index + 1}</div>
                {#if contentPreview(item)}
                  <div class="truncate text-[12.5px] text-[#1c1e21]" title={contentPreview(item)}>{contentPreview(item)}</div>
                {/if}
              </span>
            </span>
            <button
              type="button"
              class="shrink-0 rounded border border-[#d0d3d9] px-2 py-1 text-xs text-[#b42318] disabled:cursor-not-allowed disabled:opacity-50"
              {disabled}
              onclick={(event) => {
                event.preventDefault();
                removeItem(index);
              }}
            >
              Remove
            </button>
          </summary>
          <div class="border-t border-[#d0d3d9] px-3 py-3">
            <FieldsetFields {fields} value={item} {disabled} onChange={(next) => updateItem(index, next)} {onCommit} />
          </div>
        </details>
      </div>
    {/each}
  {/if}

  <button
    type="button"
    class="w-full rounded border border-dashed border-[#2f6fed]/40 px-4 py-2.5 text-[12.5px] font-semibold text-[#2f6fed] disabled:cursor-not-allowed disabled:opacity-50"
    {disabled}
    onclick={addItem}
  >
    Add item
  </button>
</div>
