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
    onClose: () => void;
    onStatusChange: (status: SaveStatus) => void;
    onDraftSaved: () => void;
  }

  let { schema, open, activeCollection, onClose, onStatusChange, onDraftSaved }: Props = $props();

  const sidebarGroups = [
    { key: "content", label: "Page Content" },
    { key: "settings", label: "Settings" },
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
  let status = $derived.by<SaveStatus>(() => {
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
    onStatusChange(status);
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
</script>

<aside
  id="nikocms-sidebar"
  class:translate-x-0={open}
  class:translate-x-full={!open}
  class="fixed top-12 right-0 bottom-0 z-90 flex w-full max-w-lg flex-col overflow-hidden border-l border-white/10 bg-stone-900 text-stone-100 shadow-2xl shadow-black/40 transition-transform duration-200 motion-reduce:transition-none"
  aria-label="Content editor"
  aria-hidden={!open}
  inert={!open}
>
  <header class="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
    <div>
      <p class="text-xs font-semibold tracking-[0.16em] text-brand-300 uppercase">Draft content</p>
      <h2 class="mt-1 text-lg font-semibold text-white">Edit content</h2>
    </div>

    <button
      type="button"
      class="rounded-md px-2 py-1 text-xl leading-none text-stone-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-300"
      aria-label="Close editor"
      onclick={onClose}
    >
      ×
    </button>
  </header>

  {#if operation === "loading"}
    <div class="grid flex-1 place-items-center px-6 text-sm text-stone-400">Loading draft…</div>
  {:else if !draft}
    <div class="grid flex-1 place-items-center px-6 text-center">
      <div>
        <p class="text-sm text-red-300" role="alert">{errorMessage}</p>
        <button type="button" class="mt-4 rounded-lg border border-white/15 px-4 py-2 text-sm text-white transition hover:bg-white/10" onclick={fetchDraft}>
          Try again
        </button>
      </div>
    </div>
  {:else}
    <div class="flex-1 overflow-y-auto px-5 py-5">
      {#each groupedCollections as group (group.key)}
        {#if group.entries.length > 0}
          <p class="mt-6 mb-2 px-1 text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase first:mt-0">
            {group.label}
          </p>
          <div class="space-y-3">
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
                    fields={{ heading: collection.heading }}
                    value={section}
                    disabled={operation === "saving"}
                    onChange={(next) => updateCollection(key, next)}
                    onCommit={() => void queueSave()}
                  />
                  <ListCollectionEditor
                    fields={collection.fields}
                    itemLabelField={collection.itemLabelField}
                    items={(section.items as Record<string, unknown>[]) ?? []}
                    disabled={operation === "saving"}
                    onChange={(next) => updateCollection(key, { ...section, items: next })}
                    onCommit={() => void queueSave()}
                  />
                {:else}
                  <ListCollectionEditor
                    fields={collection.fields}
                    itemLabelField={collection.itemLabelField}
                    items={(draft[key] as Record<string, unknown>[]) ?? []}
                    disabled={operation === "saving"}
                    onChange={(next) => updateCollection(key, next)}
                    onCommit={() => void queueSave()}
                  />
                {/if}
              </CollectionAccordion>
            {/each}
          </div>
        {/if}
      {/each}
    </div>

    <footer class="shrink-0 border-t border-white/10 bg-stone-900 px-5 py-4">
      {#if operation === "error"}
        <p class="mb-3 text-xs leading-5 text-red-300" role="alert">{errorMessage}</p>
      {/if}

      <p class="text-xs text-stone-500">Draft changes save automatically when you leave a field.</p>
    </footer>
  {/if}
</aside>
