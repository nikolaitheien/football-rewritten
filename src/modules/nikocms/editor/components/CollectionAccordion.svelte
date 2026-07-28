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

<details bind:this={detailsEl} class="group rounded-xl border border-white/10 bg-white/3" data-collection-panel={collectionKey}>
  <summary class="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white">
    {title}
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      class="h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 group-open:rotate-180"
    >
      <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 9l6 6l6-6" />
    </svg>
  </summary>
  <div class="space-y-4 border-t border-white/10 p-4">
    {@render children()}
  </div>
</details>
