<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    collectionKey: string;
    title: string;
    /** Set by AdminShell when the matching page section is clicked — forces this accordion open and scrolls to it. */
    activeCollection?: string;
    children: Snippet;
  }

  let { collectionKey, title, activeCollection, children }: Props = $props();
  let detailsEl = $state<HTMLDetailsElement>();

  $effect(() => {
    if (activeCollection === collectionKey && detailsEl) {
      detailsEl.open = true;
      detailsEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
</script>

<details bind:this={detailsEl} class="group rounded border border-[#d0d3d9] bg-white" data-collection-panel={collectionKey}>
  <summary class="flex cursor-pointer list-none items-center justify-between gap-3 rounded px-3 py-2 text-[12px] font-semibold text-[#3a3d42]">
    {title}
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      class="h-3.5 w-3.5 shrink-0 text-[#9aa0a8] transition-transform duration-200 group-open:rotate-180"
    >
      <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 9l6 6l6-6" />
    </svg>
  </summary>
  <div class="space-y-3 border-t border-[#d0d3d9] p-3">
    {@render children()}
  </div>
</details>
