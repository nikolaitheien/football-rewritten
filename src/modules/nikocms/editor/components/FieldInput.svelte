<script lang="ts">
  import type { FieldDef, FieldType } from "../../content/models";
  import BooleanField from "./fields/BooleanField.svelte";
  import DatetimeField from "./fields/DatetimeField.svelte";
  import EnumField from "./fields/EnumField.svelte";
  import ImageField from "./fields/ImageField.svelte";
  import NumberField from "./fields/NumberField.svelte";
  import ObjectListField from "./fields/ObjectListField.svelte";
  import RepeaterField from "./fields/RepeaterField.svelte";
  import TextareaField from "./fields/TextareaField.svelte";
  import TextField from "./fields/TextField.svelte";

  interface Props {
    field: FieldDef;
    // biome-ignore lint/suspicious/noExplicitAny: the shape depends on field.fieldType, resolved generically below.
    value: any;
    disabled: boolean;
    // biome-ignore lint/suspicious/noExplicitAny: mirrors `value`.
    onChange: (value: any) => void;
    onCommit: () => void;
  }

  let { field, value, disabled, onChange, onCommit }: Props = $props();

  /**
   * The actual field-type registry: adding a new `FieldType` only ever means
   * adding a component here (and to `FieldDef`/the schema DSL) — nothing
   * else in the admin UI needs to change.
   */
  const registry: Record<FieldType, unknown> = {
    text: TextField,
    textarea: TextareaField,
    number: NumberField,
    boolean: BooleanField,
    datetime: DatetimeField,
    enum: EnumField,
    image: ImageField,
    repeater: RepeaterField,
    objectList: ObjectListField,
  };

  // biome-ignore lint/suspicious/noExplicitAny: dispatched dynamically by fieldType; each concrete component narrows its own props.
  let Component = $derived(registry[field.fieldType] as any);
</script>

<Component {field} {value} {disabled} {onChange} {onCommit} />
