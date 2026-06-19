import { $interactables } from "./windows.ts";
import { $dock_state } from "./items.ts";
import { effect } from "@preact/signals";
import { WegItemType } from "@seelen-ui/lib/types";
import type { AppOrFileWegItem } from "../types.ts";
import {
  computeUnpinnedItemsToRemove,
  computeUncoveredWindows,
  deduplicateNewItems,
  insertItemsBeforeSeparator,
} from "libs/ui/shared/weg/state-logic";

effect(() => {
  const interactables = $interactables.value;
  const state = $dock_state.value;

  const appOrFileItems = state.items.filter(
    (item): item is AppOrFileWegItem => item.type === WegItemType.AppOrFile,
  );

  const itemsToRemove = computeUnpinnedItemsToRemove(appOrFileItems, interactables);

  const remainingItems = appOrFileItems.filter((item) => !itemsToRemove.has(item.id));
  const uncoveredWindows = computeUncoveredWindows(interactables, remainingItems);

  const newItems = deduplicateNewItems(uncoveredWindows);

  if (itemsToRemove.size === 0 && newItems.length === 0) return;

  const filteredItems = state.items.filter((item) => !itemsToRemove.has(item.id));
  $dock_state.value = {
    ...state,
    items: insertItemsBeforeSeparator(filteredItems, newItems),
  };
});

export * from "./settings.ts";
export * from "./windows.ts";
export * from "./system.ts";
export * from "./items.ts";
export * from "./hidden.ts";
