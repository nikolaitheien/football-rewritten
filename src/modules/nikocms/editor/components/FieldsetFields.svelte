<script lang="ts">
  import type { FieldDef } from "../../content/models";
  import FieldInput from "./FieldInput.svelte";

  interface Props {
    fields: Record<string, FieldDef>;
    value: Record<string, unknown>;
    disabled: boolean;
    onChange: (value: Record<string, unknown>) => void;
    onCommit: () => void;
  }

  let { fields, value, disabled, onChange, onCommit }: Props = $props();
</script>

<div class="space-y-4">
  {#each Object.entries(fields) as [key, field] (key)}
    <FieldInput
      {field}
      value={value?.[key]}
      {disabled}
      onChange={(next) => onChange({ ...value, [key]: next })}
      {onCommit}
    />
  {/each}
</div>
