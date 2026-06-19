import { WegItemType } from "@seelen-ui/lib/types";
import { interactables } from "./windows.svelte.ts";
import { dockState } from "./items.svelte.ts";
import type { AppOrFileWegItem } from "../types.ts";
import {
  computeUnpinnedItemsToRemove,
  computeUncoveredWindows,
  deduplicateNewItems,
  insertItemsBeforeSeparator,
} from "libs/ui/shared/weg/state-logic.ts";

$effect.root(() => {
  $effect(() => {
    const windows = interactables.value;
    const state = dockState.state;

    const appOrFileItems = state.items.filter(
      (item): item is AppOrFileWegItem => item.type === WegItemType.AppOrFile,
    );

    const itemsToRemove = computeUnpinnedItemsToRemove(appOrFileItems, windows);

    const remainingItems = appOrFileItems.filter((item) => !itemsToRemove.has(item.id));
    const uncoveredWindows = computeUncoveredWindows(windows, remainingItems);

    const newItems = deduplicateNewItems(uncoveredWindows);

    if (itemsToRemove.size === 0 && newItems.length === 0) return;

    const filteredItems = state.items.filter((item) => !itemsToRemove.has(item.id));
    dockState.state = {
      ...state,
      items: insertItemsBeforeSeparator(filteredItems, newItems),
    };
  });
});

export * from "./settings.svelte.ts";
export * from "./windows.svelte.ts";
export * from "./system.svelte.ts";
export * from "./items.svelte.ts";
export * from "./hidden.svelte.ts";
