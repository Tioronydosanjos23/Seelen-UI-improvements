<script lang="ts">
  import { SystrayIconAction, type SysTrayIconId } from "@seelen-ui/lib/types";
  import { state } from "./state.svelte";
  import { convertFileSrc } from "@tauri-apps/api/core";
  import { invoke, SeelenCommand, Widget } from "@seelen-ui/lib";
  import { MissingIcon } from "libs/ui/svelte/components/Icon";

  $effect(() => {
    Widget.getCurrent().ready();
  });

  function onClick(event: MouseEvent, id: SysTrayIconId) {
    // prevent be triggered by double click
    if (event.detail === 2) {
      return;
    }

    let action = SystrayIconAction.LeftClick;

    if (event.button === 1) {
      action = SystrayIconAction.MiddleClick;
    } else if (event.button === 2) {
      action = SystrayIconAction.RightClick;
    }

    invoke(SeelenCommand.SendSystemTrayIconAction, {
      id,
      action,
    });
  }

  function onDoubleClick(e: MouseEvent, id: SysTrayIconId) {
    e.preventDefault();
    e.stopPropagation();
    invoke(SeelenCommand.SendSystemTrayIconAction, {
      id,
      action: SystrayIconAction.LeftDoubleClick,
    });
  }

  const GUIDS_TO_IGNORE = [
    "7820ae73-23e3-4229-82c1-e41cb67d5b9c", // speaker volument icon
    "7820ae74-23e3-4229-82c1-e41cb67d5b9c", // network icon
    "7820ae75-23e3-4229-82c1-e41cb67d5b9c", // battery icon
  ];

  function handleError(error: unknown) {
    console.error("[System Tray]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">System Tray Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div class={["slu-std-popover", "system-tray"]}>
  {#each state.trayItems as item}
    {#if item.is_visible && (!item.guid || !GUIDS_TO_IGNORE.includes(item.guid))}
      <button
        class="system-tray-item"
        onclick={(e) => onClick(e, item.stable_id)}
        ondblclick={(e) => onDoubleClick(e, item.stable_id)}
        oncontextmenu={(e) => onClick(e, item.stable_id)}
        onmouseenter={() => {
          /* invoke(SeelenCommand.SendSystemTrayIconAction, {
            id: item.stable_id,
            action: SystrayIconAction.HoverEnter,
          }); */
        }}
        onmousemove={() => {
          /* invoke(SeelenCommand.SendSystemTrayIconAction, {
            id: item.stable_id,
            action: SystrayIconAction.HoverMove,
          }); */
        }}
        onmouseleave={() => {
          /* invoke(SeelenCommand.SendSystemTrayIconAction, {
            id: item.stable_id,
            action: SystrayIconAction.HoverLeave,
          }); */
        }}
      >
        <div class="system-tray-item-icon-box">
          {#if !!item.icon_path}
            <img
              class="system-tray-item-icon"
              src={convertFileSrc(item.icon_path) + `?hash=${item.icon_image_hash || "null"}`}
              alt=""
            />
          {:else}
            <MissingIcon class="system-tray-item-icon" />
          {/if}
        </div>
        <span class="system-tray-item-label">
          {item.tooltip || item.guid || `${item.window_handle?.toString(16)}::${item.uid}`}
        </span>
      </button>
    {/if}
  {/each}
</div>
</svelte:boundary>
