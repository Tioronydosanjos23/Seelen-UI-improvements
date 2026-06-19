<script lang="ts">
  import { invoke, SeelenCommand } from "@seelen-ui/lib";
  import { SpecificIcon } from "libs/ui/svelte/components/Icon/index.ts";
  import { t } from "../../i18n/index.ts";
  import type { StartMenuWegItem } from "../../types.ts";
  import { settingsState } from "../../state/settings.svelte.ts";
  import { getMenuForItem } from "../../generalMenu.ts";
  import { windowsState } from "../../state/windows.svelte.ts";
  import { getDockContextMenuAlignment } from "libs/ui/shared/weg/state-logic.ts";

  interface Props {
    item: StartMenuWegItem;
  }

  let { item }: Props = $props();

  const startMenuExes = ["SearchHost.exe", "StartMenuExperienceHost.exe"];
  const isStartMenuOpen = $derived(
    startMenuExes.some((program) => (windowsState.delayedFocused?.exe || "").endsWith(program)),
  );

  function onClick() {
    if (!isStartMenuOpen) {
      invoke(SeelenCommand.ShowStartMenu);
    }
  }

  function onContextMenu(e: MouseEvent) {
    e.stopPropagation();
    const { alignX, alignY } = getDockContextMenuAlignment(settingsState.position);
    invoke(SeelenCommand.TriggerContextMenu, {
      menu: { ...getMenuForItem($t, item), alignX, alignY },
      forwardTo: null,
    });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  }
</script>

<div
  role="button"
  tabindex="0"
  class="weg-item weg-item-start"
  aria-label="Start menu"
  onclick={onClick}
  oncontextmenu={onContextMenu}
  onkeydown={onKeyDown}
>
  <SpecificIcon class="weg-item-icon weg-item-start-icon" name="@seelen/weg::start-menu" />
</div>
