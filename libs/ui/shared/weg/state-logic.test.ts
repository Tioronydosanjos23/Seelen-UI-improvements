import { assertEquals, assertExists } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  getWindowsForItem,
  getDockContextMenuAlignment,
  isHorizontalDock,
  getStateFromStored,
  computeSavePayload,
  computeUnpinnedItemsToRemove,
  computeUncoveredWindows,
  deduplicateNewItems,
  insertItemsBeforeSeparator,
  removeItemById,
  pinItem,
  unpinItem,
  addModuleIfMissing,
  toRgba,
  toHGradient,
  toVGradient,
  rectsOverlap,
  computeHiddenState,
  computeMouseAtEdge,
  computeWorkArea,
  computeWidgetRect,
  windowGradientCSS,
  HARDCODED_SEPARATOR_LEFT,
  HARDCODED_SEPARATOR_RIGHT,
} from "./state-logic.ts";
import type { UserAppWindow } from "@seelen-ui/lib/types";
import type { AppOrFileWegItem, SeparatorWegItem } from "./types.ts";

const Sides = {
  Left: "Left" as const,
  Right: "Right" as const,
  Top: "Top" as const,
  Bottom: "Bottom" as const,
} as const;

const Alignments = {
  Start: "Start" as const,
  Center: "Center" as const,
  End: "End" as const,
} as const;

const WegItemType = {
  AppOrFile: "AppOrFile" as const,
  Separator: "Separator" as const,
  Media: "Media" as const,
  StartMenu: "StartMenu" as const,
  ShowDesktop: "ShowDesktop" as const,
  TrashBin: "TrashBin" as const,
} as const;

function makeWindow(overrides: Partial<UserAppWindow> & { hwnd?: number }): UserAppWindow {
  return {
    hwnd: 1,
    monitor: 0,
    title: "Test",
    appName: "TestApp",
    isZoomed: false,
    isIconic: false,
    isFullscreen: false,
    umid: null,
    process: { id: 100, path: null },
    preventPinning: false,
    relaunch: null,
    rect: null,
    lastForegroundAt: 0,
    ...overrides,
  } as unknown as UserAppWindow;
}

function makeItem(overrides: Partial<AppOrFileWegItem> = {}): AppOrFileWegItem {
  return {
    id: "test-id",
    type: WegItemType.AppOrFile,
    displayName: "Test",
    umid: null,
    path: "",
    pinned: false,
    preventPinning: false,
    relaunch: null,
    ...overrides,
  } as unknown as AppOrFileWegItem;
}

function makeSeparator(id: string): SeparatorWegItem {
  return { id, type: WegItemType.Separator } as unknown as SeparatorWegItem;
}

// --- getWindowsForItem ---
Deno.test("getWindowsForItem filters windows by umid", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: "app-1" }),
    makeWindow({ hwnd: 2, umid: "app-2" }),
    makeWindow({ hwnd: 3, umid: "app-1" }),
  ];
  const item = makeItem({ umid: "app-1", path: "" });
  const result = getWindowsForItem(item, windows);
  assertEquals(result.length, 2);
  assertEquals(result[0].hwnd, 1);
  assertEquals(result[1].hwnd, 3);
});

Deno.test("getWindowsForItem filters windows by path when umid is null", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: null, process: { id: 1, path: "C:/Programs/app.exe" } }),
    makeWindow({ hwnd: 2, umid: null, process: { id: 2, path: "C:/Programs/other.exe" } }),
  ];
  const item = makeItem({ umid: null, path: "C:/Programs/app.exe" });
  const result = getWindowsForItem(item, windows);
  assertEquals(result.length, 1);
  assertEquals(result[0].hwnd, 1);
});

Deno.test("getWindowsForItem matches by relaunch command", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: null, process: { id: 1, path: "C:/app.exe" } }),
  ];
  const item = makeItem({
    umid: null,
    path: "different/path",
    relaunch: { command: "C:/APP.EXE", args: null, workingDir: null, icon: null },
  });
  const result = getWindowsForItem(item, windows);
  assertEquals(result.length, 1);
});

Deno.test("getWindowsForItem returns empty when no match", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: "other" }),
  ];
  const item = makeItem({ umid: "target" });
  const result = getWindowsForItem(item, windows);
  assertEquals(result.length, 0);
});

Deno.test("getWindowsForItem returns empty for empty interactables", () => {
  const item = makeItem({ umid: "app-1" });
  const result = getWindowsForItem(item, []);
  assertEquals(result.length, 0);
});

// --- getDockContextMenuAlignment ---
Deno.test("getDockContextMenuAlignment returns Center/End for Bottom", () => {
  const result = getDockContextMenuAlignment(Sides.Bottom);
  assertEquals(result, { alignX: Alignments.Center, alignY: Alignments.End });
});

Deno.test("getDockContextMenuAlignment returns Center/Start for Top", () => {
  const result = getDockContextMenuAlignment(Sides.Top);
  assertEquals(result, { alignX: Alignments.Center, alignY: Alignments.Start });
});

Deno.test("getDockContextMenuAlignment returns Start/Center for Left", () => {
  const result = getDockContextMenuAlignment(Sides.Left);
  assertEquals(result, { alignX: Alignments.Start, alignY: Alignments.Center });
});

Deno.test("getDockContextMenuAlignment returns End/Center for Right", () => {
  const result = getDockContextMenuAlignment(Sides.Right);
  assertEquals(result, { alignX: Alignments.End, alignY: Alignments.Center });
});

// --- isHorizontalDock ---
Deno.test("isHorizontalDock returns true for Top", () => {
  assertEquals(isHorizontalDock(Sides.Top), true);
});

Deno.test("isHorizontalDock returns true for Bottom", () => {
  assertEquals(isHorizontalDock(Sides.Bottom), true);
});

Deno.test("isHorizontalDock returns false for Left", () => {
  assertEquals(isHorizontalDock(Sides.Left), false);
});

Deno.test("isHorizontalDock returns false for Right", () => {
  assertEquals(isHorizontalDock(Sides.Right), false);
});

// --- getStateFromStored / computeSavePayload roundtrip ---
Deno.test("getStateFromStored inserts hardcoded separators between sections", () => {
  const state = {
    isReorderDisabled: false,
    left: [makeItem({ id: "l1" })],
    center: [makeItem({ id: "c1" })],
    right: [makeItem({ id: "r1" })],
  };
  const result = getStateFromStored(state as any);
  assertEquals(result.items.length, 5);
  assertEquals(result.items[0].id, "l1");
  assertEquals(result.items[1].id, HARDCODED_SEPARATOR_LEFT.id);
  assertEquals(result.items[2].id, "c1");
  assertEquals(result.items[3].id, HARDCODED_SEPARATOR_RIGHT.id);
  assertEquals(result.items[4].id, "r1");
});

Deno.test("computeSavePayload splits items back into left/center/right", () => {
  const state = {
    isReorderDisabled: true,
    items: [
      makeItem({ id: "l1" }),
      makeSeparator(HARDCODED_SEPARATOR_LEFT.id),
      makeItem({ id: "c1" }),
      makeSeparator(HARDCODED_SEPARATOR_RIGHT.id),
      makeItem({ id: "r1" }),
    ],
  };
  const result = computeSavePayload(state as any);
  assertEquals(result.isReorderDisabled, true);
  assertEquals(result.left.length, 1);
  assertEquals(result.left[0].id, "l1");
  assertEquals(result.center.length, 1);
  assertEquals(result.center[0].id, "c1");
  assertEquals(result.right.length, 1);
  assertEquals(result.right[0].id, "r1");
});

// --- computeUnpinnedItemsToRemove ---
Deno.test("computeUnpinnedItemsToRemove returns ids of unpinied items with no matching windows", () => {
  const windows = [makeWindow({ hwnd: 1, umid: "app-1" })];
  const items = [
    makeItem({ id: "pinned", umid: "app-1", pinned: true }),
    makeItem({ id: "no-match", umid: "gone", pinned: false }),
  ];
  const result = computeUnpinnedItemsToRemove(items, windows);
  assertEquals(result.has("no-match"), true);
  assertEquals(result.has("pinned"), false);
});

Deno.test("computeUnpinnedItemsToRemove keeps pinned items even without windows", () => {
  const items = [makeItem({ id: "p1", pinned: true, umid: "ghost" })];
  const result = computeUnpinnedItemsToRemove(items, []);
  assertEquals(result.size, 0);
});

// --- computeUncoveredWindows ---
Deno.test("computeUncoveredWindows returns windows not matched by any item", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: "matched" }),
    makeWindow({ hwnd: 2, umid: "uncovered" }),
  ];
  const items = [makeItem({ id: "i1", umid: "matched" })];
  const result = computeUncoveredWindows(windows, items);
  assertEquals(result.length, 1);
  assertEquals(result[0].hwnd, 2);
});

Deno.test("computeUncoveredWindows returns all windows when no items", () => {
  const windows = [makeWindow({ hwnd: 1 }), makeWindow({ hwnd: 2 })];
  const result = computeUncoveredWindows(windows, []);
  assertEquals(result.length, 2);
});

Deno.test("computeUncoveredWindows returns empty when all covered", () => {
  const windows = [makeWindow({ hwnd: 1, umid: "a" })];
  const items = [makeItem({ umid: "a" })];
  const result = computeUncoveredWindows(windows, items);
  assertEquals(result.length, 0);
});

// --- deduplicateNewItems ---
Deno.test("deduplicateNewItems creates unique items from windows", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: "a", appName: "App A", process: { id: 1, path: "C:/a.exe" } }),
    makeWindow({ hwnd: 2, umid: "a", appName: "App A 2", process: { id: 2, path: "C:/a.exe" } }),
    makeWindow({ hwnd: 3, umid: "b", appName: "App B", process: { id: 3, path: "C:/b.exe" } }),
  ];
  const result = deduplicateNewItems(windows);
  assertEquals(result.length, 2);
  assertEquals(result[0].displayName, "App A");
  assertEquals(result[1].displayName, "App B");
  assertEquals(result[0].pinned, false);
  assertEquals(result[0].type, WegItemType.AppOrFile);
});

Deno.test("deduplicateNewItems skips windows with no umid and no path", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: null, process: { id: 1, path: null } }),
  ];
  const result = deduplicateNewItems(windows);
  assertEquals(result.length, 0);
});

Deno.test("deduplicateNewItems deduplicates by path when umid is null", () => {
  const windows = [
    makeWindow({ hwnd: 1, umid: null, process: { id: 1, path: "C:/same.exe" } }),
    makeWindow({ hwnd: 2, umid: null, process: { id: 2, path: "C:/same.exe" } }),
  ];
  const result = deduplicateNewItems(windows);
  assertEquals(result.length, 1);
});

// --- insertItemsBeforeSeparator ---
Deno.test("insertItemsBeforeSeparator inserts before right separator", () => {
  const items = [
    makeItem({ id: "a" }),
    makeSeparator(HARDCODED_SEPARATOR_LEFT.id),
    makeItem({ id: "b" }),
    makeSeparator(HARDCODED_SEPARATOR_RIGHT.id),
    makeItem({ id: "c" }),
  ];
  const newItems = [makeItem({ id: "new1" }), makeItem({ id: "new2" })];
  const result = insertItemsBeforeSeparator(items, newItems);
  assertEquals(result.length, 7);
  assertEquals(result[3].id, "new1");
  assertEquals(result[4].id, "new2");
  assertEquals(result[5].id, HARDCODED_SEPARATOR_RIGHT.id);
  assertEquals(result[6].id, "c");
});

// --- removeItemById ---
Deno.test("removeItemById removes the matching item", () => {
  const items = [makeItem({ id: "a" }), makeItem({ id: "b" }), makeItem({ id: "c" })];
  const result = removeItemById(items, "b");
  assertEquals(result.length, 2);
  assertEquals(result[0].id, "a");
  assertEquals(result[1].id, "c");
});

Deno.test("removeItemById returns same array when id not found", () => {
  const items = [makeItem({ id: "a" })];
  const result = removeItemById(items, "nonexistent");
  assertEquals(result.length, 1);
});

// --- pinItem / unpinItem ---
Deno.test("pinItem sets pinned to true on matching item", () => {
  const items = [makeItem({ id: "a", pinned: false }), makeItem({ id: "b", pinned: true })];
  const result = pinItem(items, "a");
  assertEquals(result[0].pinned, true);
  assertEquals(result[1].pinned, true);
});

Deno.test("pinItem does not mutate other items", () => {
  const items = [makeItem({ id: "a", pinned: false })];
  const result = pinItem(items, "b");
  assertEquals(result[0].pinned, false);
});

Deno.test("unpinItem sets pinned to false on matching item", () => {
  const items = [makeItem({ id: "a", pinned: true })];
  const result = unpinItem(items, "a");
  assertEquals(result[0].pinned, false);
});

Deno.test("unpinItem does not mutate other items", () => {
  const items = [makeItem({ id: "a", pinned: true }), makeItem({ id: "b", pinned: false })];
  const result = unpinItem(items, "a");
  assertEquals(result[0].pinned, false);
  assertEquals(result[1].pinned, false);
});

// --- addModuleIfMissing ---
Deno.test("addModuleIfMissing adds item when type is missing", () => {
  const items = [makeItem({ id: "a" })];
  const result = addModuleIfMissing(items, WegItemType.Media, "start");
  assertEquals(result.length, 2);
  assertEquals(result[0].type, WegItemType.Media);
});

Deno.test("addModuleIfMissing does not add when type exists", () => {
  const items = [{ id: "m", type: WegItemType.Media }] as any;
  const result = addModuleIfMissing(items, WegItemType.Media, "start");
  assertEquals(result.length, 1);
});

Deno.test("addModuleIfMissing appends at end with position 'end'", () => {
  const items = [makeItem({ id: "a" })];
  const result = addModuleIfMissing(items, WegItemType.TrashBin, "end");
  assertEquals(result.length, 2);
  assertEquals(result[1].type, WegItemType.TrashBin);
});

// --- toRgba ---
Deno.test("toRgba converts RGBA values to CSS string", () => {
  const result = toRgba({ r: 255, g: 128, b: 0, a: 128 });
  assertEquals(result, "rgba(255,128,0,0.502)");
});

Deno.test("toRgba handles fully opaque", () => {
  const result = toRgba({ r: 0, g: 0, b: 0, a: 255 });
  assertEquals(result, "rgba(0,0,0,1.000)");
});

// --- toHGradient ---
Deno.test("toHGradient creates horizontal gradient with 2 stops", () => {
  const stops = [
    { r: 255, g: 0, b: 0, a: 255 },
    { r: 0, g: 0, b: 255, a: 255 },
  ];
  const result = toHGradient(stops);
  assertEquals(result.includes("linear-gradient(to right,"), true);
  assertEquals(result.includes("0.0%"), true);
  assertEquals(result.includes("100.0%"), true);
});

Deno.test("toHGradient creates gradient with 3 stops at correct positions", () => {
  const stops = [
    { r: 255, g: 0, b: 0, a: 255 },
    { r: 0, g: 255, b: 0, a: 255 },
    { r: 0, g: 0, b: 255, a: 255 },
  ];
  const result = toHGradient(stops);
  assertEquals(result.includes("50.0%"), true);
});

// --- toVGradient ---
Deno.test("toVGradient creates vertical gradient", () => {
  const stops = [
    { r: 255, g: 0, b: 0, a: 255 },
    { r: 0, g: 0, b: 255, a: 255 },
  ];
  const result = toVGradient(stops);
  assertEquals(result.includes("linear-gradient(to bottom,"), true);
});

// --- rectsOverlap ---
Deno.test("rectsOverlap returns true for overlapping rects", () => {
  const a = { top: 0, bottom: 10, left: 0, right: 10 };
  const b = { top: 5, bottom: 15, left: 5, right: 15 };
  assertEquals(rectsOverlap(a, b), true);
});

Deno.test("rectsOverlap returns false for non-overlapping rects", () => {
  const a = { top: 0, bottom: 10, left: 0, right: 10 };
  const b = { top: 20, bottom: 30, left: 20, right: 30 };
  assertEquals(rectsOverlap(a, b), false);
});

Deno.test("rectsOverlap returns false for edge-touching rects (exclusive)", () => {
  const a = { top: 0, bottom: 10, left: 0, right: 10 };
  const b = { top: 10, bottom: 20, left: 0, right: 10 };
  assertEquals(rectsOverlap(a, b), false);
});

Deno.test("rectsOverlap returns true for fully contained rect", () => {
  const a = { top: 0, bottom: 20, left: 0, right: 20 };
  const b = { top: 5, bottom: 15, left: 5, right: 15 };
  assertEquals(rectsOverlap(a, b), true);
});

// --- computeHiddenState ---
Deno.test("computeHiddenState Never always returns false", () => {
  assertEquals(computeHiddenState("Never", true, true, true, true), false);
  assertEquals(computeHiddenState("Never", false, false, false, false), false);
});

Deno.test("computeHiddenState Always hides when not touch/focus/edge", () => {
  assertEquals(computeHiddenState("Always", false, false, false, false), true);
});

Deno.test("computeHiddenState Always shows when touch primary", () => {
  assertEquals(computeHiddenState("Always", true, false, false, false), false);
});

Deno.test("computeHiddenState Always shows when webview focused", () => {
  assertEquals(computeHiddenState("Always", false, true, false, false), false);
});

Deno.test("computeHiddenState Always shows when mouse over edge", () => {
  assertEquals(computeHiddenState("Always", false, false, true, false), false);
});

Deno.test("computeHiddenState OnOverlap hides only when overlapped and not focused/edge", () => {
  assertEquals(computeHiddenState("OnOverlap", false, false, false, true), true);
});

Deno.test("computeHiddenState OnOverlap shows when not overlapped", () => {
  assertEquals(computeHiddenState("OnOverlap", false, false, false, false), false);
});

Deno.test("computeHiddenState OnOverlap shows when touch primary", () => {
  assertEquals(computeHiddenState("OnOverlap", true, false, false, true), false);
});

Deno.test("computeHiddenState unknown mode defaults to false", () => {
  assertEquals(computeHiddenState("UnknownMode", false, false, false, false), false);
});

// --- computeMouseAtEdge ---
Deno.test("computeMouseAtEdge returns Top when y equals top", () => {
  const box = { top: 10, bottom: 100, left: 0, right: 200 };
  assertEquals(computeMouseAtEdge(box, 100, 10), Sides.Top);
});

Deno.test("computeMouseAtEdge returns Left when x equals left", () => {
  const box = { top: 10, bottom: 100, left: 0, right: 200 };
  assertEquals(computeMouseAtEdge(box, 0, 50), Sides.Left);
});

Deno.test("computeMouseAtEdge returns Bottom when y equals bottom-1", () => {
  const box = { top: 10, bottom: 100, left: 0, right: 200 };
  assertEquals(computeMouseAtEdge(box, 100, 99), Sides.Bottom);
});

Deno.test("computeMouseAtEdge returns Right when x equals right-1", () => {
  const box = { top: 10, bottom: 100, left: 0, right: 200 };
  assertEquals(computeMouseAtEdge(box, 199, 50), Sides.Right);
});

Deno.test("computeMouseAtEdge returns null for interior point", () => {
  const box = { top: 10, bottom: 100, left: 0, right: 200 };
  assertEquals(computeMouseAtEdge(box, 100, 50), null);
});

Deno.test("computeMouseAtEdge returns null for point outside box", () => {
  const box = { top: 10, bottom: 100, left: 0, right: 200 };
  assertEquals(computeMouseAtEdge(box, -1, 50), null);
  assertEquals(computeMouseAtEdge(box, 200, 50), null);
  assertEquals(computeMouseAtEdge(box, 100, 9), null);
  assertEquals(computeMouseAtEdge(box, 100, 100), null);
});

// --- computeWorkArea ---
Deno.test("computeWorkArea returns monitorRect when tbConfig is null", () => {
  const monitor = { top: 0, bottom: 1080, left: 0, right: 1920 };
  assertEquals(computeWorkArea(monitor, null, null, 1), monitor);
});

Deno.test("computeWorkArea returns monitorRect when tbConfig disabled", () => {
  const monitor = { top: 0, bottom: 1080, left: 0, right: 1920 };
  const tbConfig = { enabled: false, position: "Top", itemSize: 40, padding: 4, margin: 4 };
  assertEquals(computeWorkArea(monitor, tbConfig, { enabled: true }, 1), monitor);
});

Deno.test("computeWorkArea adjusts top when toolbar is at Top", () => {
  const monitor = { top: 0, bottom: 1080, left: 0, right: 1920 };
  const tbConfig = { enabled: true, position: "Top", itemSize: 40, padding: 4, margin: 4 };
  const result = computeWorkArea(monitor, tbConfig, { enabled: true }, 1);
  const expected = Math.round((40 + 4 * 2 + 4 * 2) * 1);
  assertEquals(result.top, 0 + expected);
  assertEquals(result.bottom, 1080);
});

Deno.test("computeWorkArea adjusts bottom when toolbar is at Bottom", () => {
  const monitor = { top: 0, bottom: 1080, left: 0, right: 1920 };
  const tbConfig = { enabled: true, position: "Bottom", itemSize: 40, padding: 4, margin: 4 };
  const result = computeWorkArea(monitor, tbConfig, { enabled: true }, 1);
  const expected = Math.round((40 + 4 * 2 + 4 * 2) * 1);
  assertEquals(result.bottom, 1080 - expected);
});

// --- computeWidgetRect ---
Deno.test("computeWidgetRect Bottom sets hitboxRect top", () => {
  const workArea = { top: 0, bottom: 1080, left: 0, right: 1920 };
  const { hitboxRect } = computeWidgetRect(workArea, 60, Sides.Bottom, true);
  assertEquals(hitboxRect.top, 1020);
  assertEquals(hitboxRect.bottom, 1080);
});

Deno.test("computeWidgetRect Top sets hitboxRect bottom", () => {
  const workArea = { top: 0, bottom: 1080, left: 0, right: 1920 };
  const { hitboxRect } = computeWidgetRect(workArea, 60, Sides.Top, true);
  assertEquals(hitboxRect.top, 0);
  assertEquals(hitboxRect.bottom, 60);
});

Deno.test("computeWidgetRect Left sets hitboxRect right", () => {
  const workArea = { top: 0, bottom: 1080, left: 0, right: 1920 };
  const { hitboxRect } = computeWidgetRect(workArea, 60, Sides.Left, true);
  assertEquals(hitboxRect.left, 0);
  assertEquals(hitboxRect.right, 60);
});

Deno.test("computeWidgetRect Right sets hitboxRect left", () => {
  const workArea = { top: 0, bottom: 1080, left: 0, right: 1920 };
  const { hitboxRect } = computeWidgetRect(workArea, 60, Sides.Right, true);
  assertEquals(hitboxRect.left, 1860);
  assertEquals(hitboxRect.right, 1920);
});

// --- windowGradientCSS ---
Deno.test("windowGradientCSS returns horizontal gradient for Bottom", () => {
  const colors = {
    top: [{ r: 255, g: 0, b: 0, a: 255 }],
    bottom: [{ r: 0, g: 255, b: 0, a: 255 }, { r: 0, g: 0, b: 255, a: 255 }],
    left: [{ r: 100, g: 100, b: 100, a: 255 }],
    right: [{ r: 200, g: 200, b: 200, a: 255 }],
  };
  const result = windowGradientCSS(colors as any, Sides.Bottom);
  assertEquals(result.includes("linear-gradient(to right,"), true);
});

Deno.test("windowGradientCSS returns vertical gradient for Left", () => {
  const colors = {
    top: [{ r: 255, g: 0, b: 0, a: 255 }],
    bottom: [{ r: 0, g: 255, b: 0, a: 255 }],
    left: [{ r: 100, g: 100, b: 100, a: 255 }, { r: 200, g: 200, b: 200, a: 255 }],
    right: [{ r: 50, g: 50, b: 50, a: 255 }],
  };
  const result = windowGradientCSS(colors as any, Sides.Left);
  assertEquals(result.includes("linear-gradient(to bottom,"), true);
});
