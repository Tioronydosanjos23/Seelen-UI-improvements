<script lang="ts">
  import { Widget } from "@seelen-ui/lib";
  import { state } from "./state.svelte";
  import MenuItem from "./MenuItem.svelte";
  import Submenu from "./Submenu.svelte";

  $effect(() => {
    Widget.getCurrent().ready();
  });

  function handleError(error: unknown) {
    console.error("[Context Menu]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Context Menu Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div class="slu-std-popover context-menu">
  {#each state.data?.items || [] as item}
    {#if item.type === "Separator"}
      <hr />
    {:else if item.type === "Item"}
      <MenuItem {item} />
    {:else if item.type === "Submenu"}
      <Submenu {item} />
    {/if}
  {/each}
</div>
</svelte:boundary>
