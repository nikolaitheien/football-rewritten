<script lang="ts">
  import type { FieldDef } from "../../../content/models";

  interface Props {
    field: FieldDef;
    value: string;
    disabled: boolean;
    onChange: (value: string) => void;
    onCommit: () => void;
  }

  let { field, value, disabled, onChange, onCommit }: Props = $props();

  /** ISO datetime (with offset) -> the local `YYYY-MM-DDTHH:mm` a datetime-local input expects. */
  function toLocalInputValue(iso: string) {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function fromLocalInputValue(localValue: string) {
    if (!localValue) return "";
    const date = new Date(localValue);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  }

  const id = $props.id();
</script>

<div class="block">
  {#if field.label}
    <label for={id} class="mb-1.5 block text-xs font-medium text-stone-300">{field.label}</label>
  {/if}
  <input
    {id}
    class="w-full rounded-lg border border-white/10 bg-stone-950 px-3 py-2.5 text-sm text-white transition outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-400/15 [color-scheme:dark]"
    type="datetime-local"
    value={toLocalInputValue(value ?? "")}
    {disabled}
    oninput={(event) => onChange(fromLocalInputValue(event.currentTarget.value))}
    onblur={onCommit}
  />
</div>
