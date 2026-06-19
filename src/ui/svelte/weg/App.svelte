<script lang="ts">
  import { invoke, SeelenCommand, Widget } from "@seelen-ui/lib";
  import { ZOrder } from "@seelen-ui/lib/types";
  import { onMount } from "svelte";
  import { debounce } from "lodash";
  import Dock from "./components/Dock.svelte";
  import { windowsState, focused, widgetStatuses } from "./state/windows.svelte.ts";

  const startMenuExes = ["SearchHost.exe", "StartMenuExperienceHost.exe"];

  const topWindowIsFullscreen = $derived(windowsState.topInteractableWindow?.isFullscreen);

  const focusedIsAppsMenu = $derived(
    startMenuExes.some((program) => (focused.value?.exe || "").endsWith(program)) ||
      widgetStatuses.value.some(
        (w) =>
          w.widgetId === "@seelen/apps-menu" && w.webviewWindowId === focused.value?.hwnd,
      ),
  );

  const alwaysOnTop = $derived(!topWindowIsFullscreen || focusedIsAppsMenu);

  const setAlwaysOnTop = debounce((value: boolean) => {
    if (value) {
      invoke(SeelenCommand.SetSelfZOrder, { zOrder: ZOrder.TopMost });
    } else {
      invoke(SeelenCommand.SetSelfZOrder, { zOrder: ZOrder.Bottom });
    }
  }, 200);

  $effect(() => {
    setAlwaysOnTop(alwaysOnTop);
  });

  onMount(() => {
    Widget.self.ready();
  });

  function handleError(error: unknown) {
    console.error("[SeelenWeg]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Algo deu errado</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

  <Dock />
</svelte:boundary>
