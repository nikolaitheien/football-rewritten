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
    <label for={id} class="mb-1 block text-[10.5px] font-semibold tracking-[0.03em] text-[#6b7076] uppercase">{field.label}</label>
  {/if}
  <input
    {id}
    class="w-full scheme-light rounded border border-[#d0d3d9] bg-white px-2.25 py-1.75 text-[12.5px] text-[#1c1e21] outline-none focus:border-[#2f6fed] focus:ring-2 focus:ring-[#2f6fed]/25"
    type="datetime-local"
    value={toLocalInputValue(value ?? "")}
    {disabled}
    oninput={(event) => onChange(fromLocalInputValue(event.currentTarget.value))}
    onblur={onCommit}
  />
</div>
