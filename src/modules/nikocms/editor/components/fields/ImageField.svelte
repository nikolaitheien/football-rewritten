<script lang="ts">
  import type { FieldDef } from "../../../content/models";
  import { getPublicMediaUrl } from "../../../media/url";
  import { AdminApiError, uploadMedia } from "../../api";
  import { compressImageFile } from "../../lib/compressImage";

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
      const upload = kind === "image" ? await compressImageFile(file) : file;
      const media = await uploadMedia(upload, kind);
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

<section class="rounded border border-[#d0d3d9] bg-white p-3">
  <div class="flex items-center justify-between gap-3">
    {#if field.label}
      <p class="text-[10.5px] font-semibold tracking-[0.03em] text-[#6b7076] uppercase">{field.label}</p>
    {/if}
    {#if value}
      <span class="rounded-full bg-[#2f6fed]/10 px-2 py-0.5 text-[0.65rem] font-medium text-[#2f6fed]">Uploaded</span>
    {/if}
  </div>

  {#if value}
    {#if kind === "video"}
      <!-- biome-ignore lint/a11y/useMediaCaption: Admin-only preview, not public-facing content. -->
      <video class="mt-2 aspect-video w-full rounded bg-[#f4f5f7] object-cover" controls preload="metadata" src={getPublicMediaUrl(value)}></video>
    {:else}
      <img class="mt-2 aspect-video w-full rounded bg-[#f4f5f7] object-cover" src={getPublicMediaUrl(value)} alt="" />
    {/if}
    <p class="mt-2 truncate font-mono text-[0.65rem] text-[#9aa0a8]" title={value}>{value}</p>
  {/if}

  <input bind:this={input} class="sr-only" type="file" {accept} disabled={disabled || operation === "uploading"} onchange={selectFile} />

  <button
    type="button"
    class="mt-2 w-full rounded border border-[#d0d3d9] px-3 py-2 text-xs font-semibold text-[#1c1e21] disabled:cursor-not-allowed disabled:opacity-45"
    disabled={disabled || operation === "uploading"}
    onclick={() => input?.click()}
  >
    {operation === "uploading" ? "Uploading…" : value ? "Replace" : "Upload"}
  </button>

  {#if message}
    <p class="mt-2 text-xs leading-4 {operation === 'error' ? 'text-[#b42318]' : 'text-[#2f6fed]'}" role={operation === "error" ? "alert" : "status"}>
      {message}
    </p>
  {/if}
</section>
