<script lang="ts">
  import type { FieldDef } from "../../../content/models";

  interface Props {
    field: FieldDef;
    value: boolean;
    disabled: boolean;
    onChange: (value: boolean) => void;
    onCommit: () => void;
  }

  let { field, value, disabled, onChange, onCommit }: Props = $props();

  function toggle(event: Event) {
    onChange((event.currentTarget as HTMLInputElement).checked);
    onCommit();
  }

  const id = $props.id();
</script>

<div class="flex items-center gap-2">
  <input
    {id}
    class="size-4 rounded border-[#d0d3d9] bg-white text-[#2f6fed] focus:ring-2 focus:ring-[#2f6fed]/25"
    type="checkbox"
    checked={value ?? false}
    {disabled}
    onchange={toggle}
  />
  {#if field.label}
    <label for={id} class="text-[11.5px] font-medium text-[#3a3d42]">{field.label}</label>
  {/if}
</div>
