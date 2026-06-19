<script lang="ts">
  import Monitor from "./app/Monitor.svelte";
  import { state } from "./state.svelte";
  import { Widget } from "@seelen-ui/lib";

  $effect(() => {
    Widget.self.ready();
  });

  function onCancel() {
    Widget.self.hide();
  }

  function handleError(error: unknown) {
    console.error("[Workspaces Viewer]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Workspaces Viewer Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div
  class="workspaces-viewer"
  role="menu"
  tabindex="-1"
  onclick={onCancel}
  onkeydown={(e) => {
    if (e.key === "Escape") {
      onCancel();
    }
  }}
>
  {#each state.monitors as monitor}
    <Monitor {monitor} />
  {/each}
</div>
</svelte:boundary>

<style>
  :global(body) {
    overflow: hidden;
    background: transparent;
  }
</style>