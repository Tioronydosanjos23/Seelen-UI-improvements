<script lang="ts">
  import { globalState } from "./state.svelte";
  import { Widget } from "@seelen-ui/lib";
  import MainView from "./components/MainView.svelte";
  import DeviceView from "./components/DeviceView.svelte";

  function handleBack() {
    globalState.view = "main";
    globalState.selectedDeviceId = null;
  }

  $effect(() => {
    Widget.getCurrent().ready();
  });

  function handleError(error: unknown) {
    console.error("[Media Popup]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Media Popup Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div class="slu-std-popover media-popup">
  {#if globalState.view === "main"}
    <MainView />
  {:else}
    <DeviceView onBack={handleBack} />
  {/if}
</div>
</svelte:boundary>
