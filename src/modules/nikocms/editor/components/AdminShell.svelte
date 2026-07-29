<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type { SchemaDef } from "../../content/models";
  import { AdminApiError, discardDraft, loadPublishStatus, logout, publishDraft } from "../api";
  import type { SaveStatus } from "../types";
  import AdminSidebar from "./AdminSidebar.svelte";

  interface Props {
    initiallyAuthenticated: boolean;
    schema: SchemaDef;
  }

  let { initiallyAuthenticated, schema }: Props = $props();
  const isAuthenticated = untrack(() => initiallyAuthenticated);
  const SIDEBAR_STORAGE_KEY = "nikocms-sidebar-open";

  function readStoredSidebarOpen() {
    try {
      return sessionStorage.getItem(SIDEBAR_STORAGE_KEY) !== "closed";
    } catch {
      return true;
    }
  }

  let isSidebarOpen = $state(readStoredSidebarOpen());
  let isLoggingOut = $state(false);
  let logoutError = $state("");
  let publishOperation = $state<"loading" | "ready" | "publishing" | "error">("loading");
  let hasUnpublishedChanges = $state(false);
  let publishError = $state("");
  let publishStatusRequest = 0;
  let draftRevision = 0;
  let activeCollection = $state<string | undefined>();
  let saveStatus = $state<SaveStatus>({ kind: "loading", message: "Loading draft…", canUpdatePreview: false });
  let justPublished = $state(false);
  let isDiscarding = $state(false);
  let discardError = $state("");

  let canPublish = $derived(
    hasUnpublishedChanges &&
      saveStatus.kind === "saved" &&
      !saveStatus.canUpdatePreview &&
      publishOperation !== "loading" &&
      publishOperation !== "publishing" &&
      !isDiscarding,
  );

  let publishDisabledReason = $derived.by(() => {
    if (publishOperation === "loading") return "Checking publish status…";
    if (publishOperation === "publishing") return "Publishing the draft…";
    if (isDiscarding) return "Discarding the draft…";
    if (saveStatus.canUpdatePreview) return "Update the preview before publishing.";
    if (saveStatus.kind !== "saved") return "Wait until the draft is saved before publishing.";
    if (!hasUnpublishedChanges) return "The published site already matches the draft.";
    return "Publish the current draft.";
  });

  let canDiscard = $derived(
    hasUnpublishedChanges &&
      saveStatus.kind === "saved" &&
      !saveStatus.canUpdatePreview &&
      publishOperation !== "loading" &&
      publishOperation !== "publishing" &&
      !isDiscarding,
  );

  let discardDisabledReason = $derived.by(() => {
    if (isDiscarding) return "Discarding the draft…";
    if (publishOperation === "loading") return "Checking publish status…";
    if (publishOperation === "publishing") return "Publishing the draft…";
    if (saveStatus.canUpdatePreview) return "Update the preview before discarding.";
    if (saveStatus.kind !== "saved") return "Wait until the draft is saved before discarding.";
    if (!hasUnpublishedChanges) return "There are no unpublished changes to discard.";
    return "Revert the draft to the last published version.";
  });

  onMount(() => {
    if (isAuthenticated) void refreshPublishStatus();

    function handleSectionClick(event: MouseEvent) {
      if (!isSidebarOpen) return;
      const target = event.target as HTMLElement;
      if (target.closest("a, button, input, select, textarea, dialog")) return;
      const section = target.closest<HTMLElement>("[data-cms-collection]");
      if (!section?.dataset.cmsCollection) return;
      activeCollection = section.dataset.cmsCollection;
    }

    document.addEventListener("click", handleSectionClick);
    return () => document.removeEventListener("click", handleSectionClick);
  });

  $effect(() => {
    try {
      sessionStorage.setItem(SIDEBAR_STORAGE_KEY, isSidebarOpen ? "open" : "closed");
    } catch {
      // Ignore storage errors (e.g. private browsing).
    }
  });

  $effect(() => {
    const siteContent = document.querySelector<HTMLElement>("[data-site-content]");
    const editorIsDocked = isAuthenticated && isSidebarOpen;

    siteContent?.classList.toggle("lg:mr-95", editorIsDocked);

    return () => {
      siteContent?.classList.remove("lg:mr-95");
    };
  });

  async function logOut() {
    logoutError = "";
    isLoggingOut = true;

    try {
      await logout();

      if (import.meta.env.DEV) {
        window.location.reload();
      } else {
        await fetch("/cdn-cgi/access/logout", { credentials: "same-origin" }).catch(() => {});
        window.location.assign("/");
      }
    } catch {
      logoutError = "Couldn't log out. Try again.";
    } finally {
      isLoggingOut = false;
    }
  }

  async function refreshPublishStatus() {
    const request = ++publishStatusRequest;
    publishOperation = "loading";
    publishError = "";

    try {
      const hasChanges = await loadPublishStatus();
      if (request !== publishStatusRequest) return;

      hasUnpublishedChanges = hasChanges;
      publishOperation = "ready";
    } catch (error) {
      if (request !== publishStatusRequest) return;

      if (error instanceof AdminApiError && error.status === 401) {
        window.location.reload();
        return;
      }

      hasUnpublishedChanges = true;
      publishError = "Couldn't check publish status. You can still publish the draft.";
      publishOperation = "error";
    }
  }

  function draftSaved() {
    draftRevision += 1;
    publishStatusRequest += 1;
    hasUnpublishedChanges = true;
    publishError = "";

    if (publishOperation !== "publishing") {
      publishOperation = "ready";
    }
  }

  async function publish() {
    if (!canPublish) return;
    if (!window.confirm("Publish this draft to the public site?")) return;

    const revisionAtStart = draftRevision;
    publishOperation = "publishing";
    publishError = "";

    try {
      await publishDraft();

      if (revisionAtStart === draftRevision) {
        hasUnpublishedChanges = false;
      }

      publishOperation = "ready";
      justPublished = true;
      setTimeout(() => (justPublished = false), 2200);
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        window.location.reload();
        return;
      }

      publishError = error instanceof Error ? error.message : "Couldn't publish the draft.";
      publishOperation = "error";
    }
  }

  async function discard() {
    if (!canDiscard) return;
    if (!window.confirm("Discard all unpublished changes? This can't be undone.")) return;

    isDiscarding = true;
    discardError = "";

    try {
      await discardDraft();
      window.location.reload();
    } catch (error) {
      if (error instanceof AdminApiError && error.status === 401) {
        window.location.reload();
        return;
      }

      discardError = error instanceof Error ? error.message : "Couldn't discard the draft.";
      isDiscarding = false;
    }
  }
</script>

{#if isAuthenticated}
  <AdminSidebar
    {schema}
    open={isSidebarOpen}
    {activeCollection}
    status={saveStatus}
    {isLoggingOut}
    {logoutError}
    {publishError}
    {discardError}
    {hasUnpublishedChanges}
    {justPublished}
    isCheckingPublishStatus={publishOperation === "loading"}
    isPublishing={publishOperation === "publishing"}
    {isDiscarding}
    {canPublish}
    {publishDisabledReason}
    {canDiscard}
    {discardDisabledReason}
    onToggleSidebar={() => (isSidebarOpen = !isSidebarOpen)}
    onStatusChange={(status) => (saveStatus = status)}
    onDraftSaved={draftSaved}
    onUpdatePreview={() => window.location.reload()}
    onPublish={publish}
    onDiscard={discard}
    onLogout={logOut}
  />
{/if}
