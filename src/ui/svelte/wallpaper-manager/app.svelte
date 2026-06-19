<script lang="ts">
  import { Widget } from "@seelen-ui/lib";
  import MonitorContainers from "./modules/Monitor/infra.svelte";

  $effect(() => {
    Widget.self.ready();
  });

  function handleError(error: unknown) {
    console.error("[Wallpaper Manager]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Wallpaper Manager Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<MonitorContainers />
</svelte:boundary>

<style>
  :global(body) {
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: #000;
  }

  :global(#root) {
    width: 100%;
    height: 100%;
    overflow: hidden;
  }
</style>
