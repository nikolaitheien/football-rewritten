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

<details bind:this={detailsEl} class="rounded-xl border border-white/10 bg-white/3" data-collection-panel={collectionKey}>
  <summary class="cursor-pointer list-none rounded-xl px-4 py-3 text-sm font-semibold text-white">
    {title}
  </summary>
  <div class="space-y-4 border-t border-white/10 p-4">
    {@render children()}
  </div>
</details>
