<script lang="ts">
  import { Widget } from "@seelen-ui/lib";
  import { globalState } from "./state.svelte";
  import TaskItem from "./components/TaskItem.svelte";

  $effect(() => {
    Widget.self.ready({ show: false });
  });

  function handleError(error: unknown) {
    console.error("[Task Switcher]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Task Switcher Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div
  class="task-switcher-overlay"
  role="dialog"
  tabindex="-1"
  onclick={() => {
    globalState.showing = false;
  }}
  onkeypress={() => {}}
>
  <div class="task-switcher slu-std-surface">
    {#each globalState.windows as window, index (window.hwnd)}
      <TaskItem task={window} {index} />
    {/each}
  </div>
</div>
</svelte:boundary>

<style>
  :global(body) {
    overflow: hidden;
    background: transparent;
  }
</style>
