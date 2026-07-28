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
    class="size-4 rounded border-white/20 bg-stone-950 text-brand-400 focus:ring-brand-400/40"
    type="checkbox"
    checked={value ?? false}
    {disabled}
    onchange={toggle}
  />
  {#if field.label}
    <label for={id} class="text-xs font-medium text-stone-300">{field.label}</label>
  {/if}
</div>
