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

  function select(event: Event) {
    onChange((event.currentTarget as HTMLSelectElement).value);
    onCommit();
  }

  const id = $props.id();
</script>

<div class="block">
  {#if field.label}
    <label for={id} class="mb-1.5 block text-xs font-medium text-stone-300">{field.label}</label>
  {/if}
  <select
    {id}
    class="w-full rounded-lg border border-white/10 bg-stone-950 px-3 py-2.5 text-sm text-white transition outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-400/15"
    value={value ?? ""}
    {disabled}
    onchange={select}
  >
    {#each field.values ?? [] as option (option)}
      <option value={option}>{option}</option>
    {/each}
  </select>
</div>
