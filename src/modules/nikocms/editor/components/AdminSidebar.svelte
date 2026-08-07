<script lang="ts">
  import { onMount } from "svelte";
  import type { SchemaDef } from "../../content/models";
  import { AdminApiError, loadDraft, saveDraft } from "../api";
  import type { SaveStatus } from "../types";
  import { collectionLabel } from "../utils";
  import { validateDraft } from "../validation";
  import CollectionAccordion from "./CollectionAccordion.svelte";
  import FieldsetFields from "./FieldsetFields.svelte";
  import ListCollectionEditor from "./ListCollectionEditor.svelte";

  interface Props {
    schema: SchemaDef;
    open: boolean;
    activeCollection?: string;
    status: SaveStatus;
    isLoggingOut: boolean;
    logoutError: string;
    publishError: string;
    discardError: string;
    hasUnpublishedChanges: boolean;
    justPublished: boolean;
    isCheckingPublishStatus: boolean;
    isPublishing: boolean;
    isDiscarding: boolean;
    canPublish: boolean;
    publishDisabledReason: string;
    canDiscard: boolean;
    discardDisabledReason: string;
    onToggleSidebar: () => void;
    onStatusChange: (status: SaveStatus) => void;
    onDraftSaved: () => void;
    onUpdatePreview: () => void;
    onPublish: () => void;
    onDiscard: () => void;
    onLogout: () => void;
  }

  let {
    schema,
    open,
    activeCollection,
    status,
    isLoggingOut,
    logoutError,
    publishError,
    discardError,
    hasUnpublishedChanges,
    justPublished,
    isCheckingPublishStatus,
    isPublishing,
    isDiscarding,
    canPublish,
    publishDisabledReason,
    canDiscard,
    discardDisabledReason,
    onToggleSidebar,
    onStatusChange,
    onDraftSaved,
    onUpdatePreview,
    onPublish,
    onDiscard,
    onLogout,
  }: Props = $props();

  const sidebarGroups = [
    { key: "content", label: "Page Content" },
    { key: "general", label: "General" },
  ] as const;

  let groupedCollections = $derived(
    sidebarGroups.map((group) => ({
      ...group,
      entries: Object.entries(schema.collections).filter(
        ([, collection]) => (collection.group ?? "content") === group.key,
      ),
    })),
  );
  let draft = $state<Record<string, unknown> | undefined>();
  let savedSignature = $state("");
  let operation = $state<"loading" | "ready" | "saving" | "error">("loading");
  let errorMessage = $state("");
  let hasUnpreviewedChanges = $state(false);
  let saveQueued = false;
  let saveLoop: Promise<void> | undefined;

  let draftSignature = $derived(draft ? JSON.stringify(draft) : "");
  let isDirty = $derived(Boolean(draft && draftSignature !== savedSignature));
  let status_ = $derived.by<SaveStatus>(() => {
    if (operation === "loading") {
      return { kind: "loading", message: "Loading draft…", canUpdatePreview: false };
    }

    if (operation === "saving") {
      return { kind: "saving", message: "Saving draft…", canUpdatePreview: false };
    }

    if (operation === "error") {
      return { kind: "error", message: errorMessage, canUpdatePreview: false };
    }

    if (isDirty) {
      return { kind: "dirty", message: "Unsaved changes", canUpdatePreview: false };
    }

    if (hasUnpreviewedChanges) {
      return { kind: "saved", message: "Draft saved — preview needs updating", canUpdatePreview: true };
    }

    return { kind: "saved", message: "Draft is saved", canUpdatePreview: false };
  });

  $effect(() => {
    onStatusChange(status_);
  });

  $effect(() => {
    if (!isDirty) return;

    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  });

  onMount(() => {
    void fetchDraft();
  });

  async function fetchDraft() {
    operation = "loading";
    errorMessage = "";

    try {
      const content = await loadDraft();
      draft = content as Record<string, unknown>;
      savedSignature = JSON.stringify(content);
      hasUnpreviewedChanges = false;
      operation = "ready";
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        window.location.reload();
        return;
      }

      errorMessage = error instanceof Error ? error.message : "Could not load the draft.";
      operation = "error";
    }
  }

  function changed() {
    if (operation === "error") {
      operation = "ready";
      errorMessage = "";
    }
  }

  function updateCollection(key: string, value: unknown) {
    if (!draft) return;
    draft[key] = value;
    changed();
  }

  async function queueSave() {
    if (!draft || !isDirty) return;

    saveQueued = true;

    if (saveLoop) {
      await saveLoop;
      return;
    }

    saveLoop = runSaveLoop();

    try {
      await saveLoop;
    } finally {
      saveLoop = undefined;
    }
  }

  async function runSaveLoop() {
    while (saveQueued && draft) {
      saveQueued = false;
      const snapshot = $state.snapshot(draft);
      const validation = validateDraft(schema.zod, snapshot);

      if (!validation.success) {
        errorMessage = validation.message;
        operation = "error";
        return;
      }

      operation = "saving";
      errorMessage = "";

      try {
        const savedContent = await saveDraft(validation.content);
        savedSignature = JSON.stringify(savedContent);
        hasUnpreviewedChanges = true;
        operation = "ready";
        onDraftSaved();
      } catch (error) {
        if (error instanceof AdminApiError && error.status === 401) {
          window.location.reload();
          return;
        }

        errorMessage = error instanceof Error ? error.message : "Could not save the draft.";
        operation = "error";
        return;
      }
    }
  }

  const CMS_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
</script>

<button
  type="button"
  style="font-family: {CMS_FONT}; right: {open ? '364px' : '16px'}"
  class="fixed top-4 z-100 flex size-8 items-center justify-center rounded-full border border-[#d0d3d9] bg-white text-[#3a3d42] shadow-[0_2px_8px_rgba(0,0,0,0.2)] transition-[right] duration-200 cursor-pointer"
  aria-label={open ? "Collapse editor" : "Open editor"}
  aria-expanded={open}
  aria-controls="nikocms-sidebar"
  onclick={onToggleSidebar}
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    aria-hidden="true"
    class="h-4 w-4 transition-transform duration-200"
    class:rotate-180={open}
  >
    <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 6l-6 6l6 6" />
  </svg>
</button>

<aside
  id="nikocms-sidebar"
  class:translate-x-0={open}
  class:translate-x-full={!open}
  style="font-family: {CMS_FONT}"
  class="fixed top-0 right-0 bottom-0 z-90 flex w-95 flex-col overflow-hidden bg-[#f4f5f7] text-[#1c1e21] border-l border-[#d0d3d9] shadow-[-4px_0_16px_rgba(0,0,0,0.15)] transition-transform duration-200 motion-reduce:transition-none"
  aria-label="Content editor"
  aria-hidden={!open}
  inert={!open}
>
  <header class="flex shrink-0 items-center justify-between gap-3 border-b border-[#d0d3d9] bg-[#e9eaed] px-4.5 py-3.5">
    <div class="flex items-center gap-2">
      <span class="inline-block size-1.75 shrink-0 rounded-full bg-[#2f6fed]" aria-hidden="true"></span>
      <div>
        <div class="text-[12.5px] font-bold tracking-[0.03em] text-[#1c1e21]">CMS</div>
        <div class="mt-px text-[10.5px] text-[#6b7076]">Football Rewritten</div>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <button
        type="button"
        class="rounded border border-[#d0d3d9] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#3a3d42] disabled:cursor-wait disabled:opacity-60"
        disabled={isLoggingOut}
        onclick={onLogout}
      >
        {isLoggingOut ? "Logging out…" : "Logout"}
      </button>
    </div>
  </header>

  {#if logoutError}
    <div class="border-b border-[#d0d3d9] bg-[#fdecea] px-4.5 py-2 text-[11.5px] font-semibold text-[#8a1c1c]" role="alert">
      {logoutError}
    </div>
  {/if}

  {#if hasUnpublishedChanges}
    <div class="border-b border-[#d0d3d9] bg-[#fff4d6] px-4.5 py-2 text-[11.5px] font-semibold text-[#8a6300]">
      Unpublished changes
    </div>
  {/if}

  <div class="flex-1 overflow-y-auto px-4.5 py-2">
    {#if operation === "loading" && !draft}
      <div class="grid h-full place-items-center text-[12.5px] text-[#6b7076]">Loading draft…</div>
    {:else if !draft}
      <div class="grid h-full place-items-center text-center">
        <div>
          <p class="text-[12.5px] text-[#b42318]" role="alert">{errorMessage}</p>
          <button
            type="button"
            class="mt-3 rounded-md border border-[#d0d3d9] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#1c1e21] cursor-pointer"
            onclick={fetchDraft}
          >
            Try again
          </button>
        </div>
      </div>
    {:else}
      {#each groupedCollections as group (group.key)}
        {#if group.entries.length > 0}
          <details open class="group mt-1 first:mt-0">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-2 rounded px-1 py-2.5 text-[12.5px] font-bold tracking-[0.02em] text-[#1c1e21] uppercase select-none">
              {group.label}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                aria-hidden="true"
                class="h-3.5 w-3.5 shrink-0 text-[#9aa0a8] transition-transform duration-200 group-open:rotate-180"
              >
                <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 9l6 6l6-6" />
              </svg>
            </summary>
            <div class="space-y-1 pb-2 pl-1.5">
              {#each group.entries as [key, collection] (key)}
                <CollectionAccordion collectionKey={key} title={collectionLabel(key)} {activeCollection}>
                  {#if collection.mode === "singleton"}
                    <FieldsetFields
                      fields={collection.fields}
                      value={(draft[key] as Record<string, unknown>) ?? {}}
                      disabled={operation === "saving"}
                      onChange={(next) => updateCollection(key, next)}
                      onCommit={() => void queueSave()}
                    />
                  {:else if collection.heading}
                    {@const section = (draft[key] as Record<string, unknown>) ?? {}}
                    <FieldsetFields
                      fields={collection.image
                        ? { heading: collection.heading, image: collection.image }
                        : { heading: collection.heading }}
                      value={section}
                      disabled={operation === "saving"}
                      onChange={(next) => updateCollection(key, next)}
                      onCommit={() => void queueSave()}
                    />
                    <ListCollectionEditor
                      fields={collection.fields}
                      itemLabelField={collection.itemLabelField}
                      collectionTitle={collectionLabel(key)}
                      items={(section.items as Record<string, unknown>[]) ?? []}
                      disabled={operation === "saving"}
                      onChange={(next) => updateCollection(key, { ...section, items: next })}
                      onCommit={() => void queueSave()}
                    />
                  {:else}
                    <ListCollectionEditor
                      fields={collection.fields}
                      itemLabelField={collection.itemLabelField}
                      collectionTitle={collectionLabel(key)}
                      items={(draft[key] as Record<string, unknown>[]) ?? []}
                      disabled={operation === "saving"}
                      onChange={(next) => updateCollection(key, next)}
                      onCommit={() => void queueSave()}
                    />
                  {/if}
                </CollectionAccordion>
              {/each}
            </div>
          </details>
        {/if}
      {/each}
    {/if}
  </div>

  <footer class="shrink-0 border-t border-[#d0d3d9] bg-white px-4.5 py-3.5">
    {#if justPublished}
      <div class="mb-2.5 text-xs font-bold text-[#1a7a3c]">Published successfully.</div>
    {/if}

    {#if publishError || discardError}
      <p class="mb-2.5 text-[11.5px] leading-4 text-[#b42318]" role="alert">{publishError || discardError}</p>
    {:else if status.canUpdatePreview}
      <button
        type="button"
        class="mb-2.5 w-full rounded-md border border-[#d0d3d9] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#2f6fed] cursor-pointer"
        onclick={onUpdatePreview}
      >
        Update preview
      </button>
    {:else}
      <p class="mb-2.5 text-[11px] text-[#9aa0a8]">{status.message}</p>
    {/if}

    <div class="flex gap-2">
      <button
        type="button"
        class="flex-1 rounded border border-[#d0d3d9] bg-white px-2.5 py-2.5 text-[12.5px] font-semibold text-[#3a3d42] disabled:cursor-not-allowed disabled:opacity-50"
        disabled={!canDiscard}
        title={discardDisabledReason}
        onclick={onDiscard}
      >
        {isDiscarding ? "Discarding…" : "Discard"}
      </button>
      <button
        type="button"
        class="flex-1 rounded border-none bg-[#2f6fed] px-2.5 py-2.5 text-[12.5px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        disabled={!canPublish}
        title={publishDisabledReason}
        onclick={onPublish}
      >
        {isCheckingPublishStatus ? "Checking…" : isPublishing ? "Publishing…" : hasUnpublishedChanges || status.kind !== "saved" ? "Publish" : "Published"}
      </button>
    </div>
  </footer>
</aside>
