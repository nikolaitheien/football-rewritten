<script lang="ts">
  import type { FieldDef } from "../../../content/models";
  import { getPublicMediaUrl } from "../../../media";
  import { AdminApiError, uploadMedia } from "../../api";

  interface Props {
    field: FieldDef;
    value: string;
    disabled: boolean;
    onChange: (value: string) => void;
    onCommit: () => void;
  }

  let { field, value, disabled, onChange, onCommit }: Props = $props();
  let kind = $derived(field.mediaKind ?? "image");
  let accept = $derived(kind === "video" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp,image/gif");
  let maxBytes = $derived(kind === "video" ? 200 * 1024 * 1024 : 20 * 1024 * 1024);

  let operation = $state<"ready" | "uploading" | "error">("ready");
  let message = $state("");
  let input = $state<HTMLInputElement>();

  async function selectFile(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    const file = target.files?.[0];

    if (!file) return;

    message = "";

    if (file.size > maxBytes) {
      operation = "error";
      message = `The file must be ${maxBytes / 1024 / 1024} MB or smaller.`;
      target.value = "";
      return;
    }

    operation = "uploading";

    try {
      const media = await uploadMedia(file, kind);
      onChange(media.key);
      onCommit();
      operation = "ready";
      message = `${file.name} uploaded.`;
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        window.location.reload();
        return;
      }

      operation = "error";
      message = error instanceof Error ? error.message : "The file could not be uploaded.";
    } finally {
      target.value = "";
    }
  }
</script>

<section class="rounded-lg border border-white/10 bg-stone-950/60 p-3">
  <div class="flex items-center justify-between gap-3">
    {#if field.label}
      <p class="text-xs font-medium text-stone-300">{field.label}</p>
    {/if}
    {#if value}
      <span class="rounded-full bg-brand-400/10 px-2 py-0.5 text-[0.65rem] font-medium text-brand-300">Uploaded</span>
    {/if}
  </div>

  {#if value}
    {#if kind === "video"}
      <!-- biome-ignore lint/a11y/useMediaCaption: Admin-only preview, not public-facing content. -->
      <video class="mt-3 aspect-video w-full rounded-lg bg-stone-900 object-cover" controls preload="metadata" src={getPublicMediaUrl(value)}></video>
    {:else}
      <img class="mt-3 aspect-video w-full rounded-lg bg-stone-900 object-cover" src={getPublicMediaUrl(value)} alt="" />
    {/if}
    <p class="mt-2 truncate font-mono text-[0.65rem] text-stone-500" title={value}>{value}</p>
  {/if}

  <input bind:this={input} class="sr-only" type="file" {accept} disabled={disabled || operation === "uploading"} onchange={selectFile} />

  <button
    type="button"
    class="mt-3 w-full rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white transition hover:border-brand-400/50 hover:bg-brand-400/5 disabled:cursor-not-allowed disabled:opacity-45"
    disabled={disabled || operation === "uploading"}
    onclick={() => input?.click()}
  >
    {operation === "uploading" ? "Uploading…" : value ? "Replace" : "Upload"}
  </button>

  {#if message}
    <p class:text-red-300={operation === "error"} class:text-brand-300={operation !== "error"} class="mt-2 text-xs leading-4" role={operation === "error" ? "alert" : "status"}>
      {message}
    </p>
  {/if}
</section>
