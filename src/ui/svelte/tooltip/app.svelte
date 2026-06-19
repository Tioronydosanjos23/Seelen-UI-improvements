<script lang="ts">
  import { Widget } from "@seelen-ui/lib";
  import { state } from "./state.svelte";

  $effect(() => {
    Widget.getCurrent().ready({ show: true });
  });

  const lines = $derived((state.text ?? "").split("\n"));

  function handleError(error: unknown) {
    console.error("[Tooltip]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Tooltip Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div class={["slu-std-surface", "tooltip"]} data-showing={state.showing}>
  {#each lines as line}
    <p>{line}</p>
  {/each}
</div>
</svelte:boundary>

<style>
  .tooltip {
    width: max-content;
    opacity: 0;

    p {
      margin-bottom: 0.8em;

      &:last-child {
        margin-bottom: 0;
      }
    }
  }

  .tooltip[data-showing="true"] {
    opacity: 1;
  }
</style>
