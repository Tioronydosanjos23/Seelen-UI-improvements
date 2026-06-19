<script lang="ts">
  import { invoke, SeelenCommand } from "@seelen-ui/lib";
  import { SpecificIcon } from "libs/ui/svelte/components/Icon/index.ts";
  import { t } from "../../i18n/index.ts";
  import type { TrashBinItem } from "../../types.ts";
  import { settingsState } from "../../state/settings.svelte.ts";
  import { getMenuForItem } from "../../generalMenu.ts";
  import { trashBinInfo } from "../../state/system.svelte.ts";
  import { getDockContextMenuAlignment } from "libs/ui/shared/weg/state-logic.ts";

  interface Props {
    item: TrashBinItem;
  }

  let { item }: Props = $props();

  const iconName = $derived(trashBinInfo.value.itemCount > 0 ? "bin::full" : "bin::empty");

  function onClick() {
    invoke(SeelenCommand.OpenFile, { path: "shell:RecycleBinFolder" });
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
  class="weg-item weg-item-show-desktop"
  aria-label="Recycle bin"
  onclick={onClick}
  oncontextmenu={onContextMenu}
  onkeydown={onKeyDown}
>
  <SpecificIcon class="weg-item-icon" name={iconName} />
</div>
