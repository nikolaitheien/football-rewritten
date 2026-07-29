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
  const id = $props.id();
</script>

<div class="block">
  {#if field.label}
    <label for={id} class="mb-1 block text-[10.5px] font-semibold tracking-[0.03em] text-[#6b7076] uppercase">{field.label}</label>
  {/if}
  <textarea
    {id}
    class="min-h-24 w-full resize-y rounded border border-[#d0d3d9] bg-white px-2.25 py-1.75 text-[12.5px] text-[#1c1e21] outline-none focus:border-[#2f6fed] focus:ring-2 focus:ring-[#2f6fed]/25"
    value={value ?? ""}
    {disabled}
    oninput={(event) => onChange(event.currentTarget.value)}
    onblur={onCommit}
  ></textarea>
</div>
