import { Alignment, SeelenWegSide, WegItemType } from "@seelen-ui/lib/types";
import type { UserAppWindow, UserAppWindowColors, WegItem, WegItems } from "@seelen-ui/lib/types";
import type { AppOrFileWegItem, SeparatorWegItem } from "./types.ts";

export interface OptimisticDockState {
  isReorderDisabled: boolean;
  items: WegItem[];
}

export const HARDCODED_SEPARATOR_LEFT: SeparatorWegItem = {
  id: "hardcoded-separator-1",
  type: WegItemType.Separator,
};

export const HARDCODED_SEPARATOR_RIGHT: SeparatorWegItem = {
  id: "hardcoded-separator-2",
  type: WegItemType.Separator,
};

// --- Pure domain functions ---

// on change of this function update src\background\widgets\weg\cli.rs too.
export function getWindowsForItem(
  item: AppOrFileWegItem,
  interactables: UserAppWindow[],
): UserAppWindow[] {
  const itemCommand = item.relaunch?.command.toLowerCase();
  const itemPath = item.path.toLowerCase();

  return interactables.filter((w) => {
    if (w.umid) {
      return item.umid === w.umid;
    }
    const winPath = w.process.path?.toLowerCase() ?? "";
    return winPath !== "" && (itemCommand === winPath || itemPath === winPath);
  });
}

export function getDockContextMenuAlignment(position: SeelenWegSide): {
  alignX: Alignment;
  alignY: Alignment;
} {
  switch (position) {
    case SeelenWegSide.Bottom:
      return { alignX: Alignment.Center, alignY: Alignment.End };
    case SeelenWegSide.Top:
      return { alignX: Alignment.Center, alignY: Alignment.Start };
    case SeelenWegSide.Left:
      return { alignX: Alignment.Start, alignY: Alignment.Center };
    case SeelenWegSide.Right:
      return { alignX: Alignment.End, alignY: Alignment.Center };
  }
}

export function isHorizontalDock(position: SeelenWegSide): boolean {
  return position === SeelenWegSide.Top || position === SeelenWegSide.Bottom;
}

export function getStateFromStored(state: WegItems): OptimisticDockState {
  return {
    isReorderDisabled: state.isReorderDisabled,
    items: [
      ...state.left,
      HARDCODED_SEPARATOR_LEFT,
      ...state.center,
      HARDCODED_SEPARATOR_RIGHT,
      ...state.right,
    ],
  };
}

export function computeSavePayload(state: OptimisticDockState) {
  const index1 = state.items.findIndex((i) => i.id === HARDCODED_SEPARATOR_LEFT.id);
  const index2 = state.items.findIndex((i) => i.id === HARDCODED_SEPARATOR_RIGHT.id);

  return {
    isReorderDisabled: state.isReorderDisabled,
    left: state.items.slice(0, index1),
    center: state.items.slice(index1 + 1, index2),
    right: state.items.slice(index2 + 1),
  };
}

export function computeUnpinnedItemsToRemove(
  appOrFileItems: AppOrFileWegItem[],
  interactables: UserAppWindow[],
): Set<string> {
  return new Set(
    appOrFileItems
      .filter((item) => !item.pinned && getWindowsForItem(item, interactables).length === 0)
      .map((item) => item.id),
  );
}

export function computeUncoveredWindows(
  interactables: UserAppWindow[],
  remainingItems: AppOrFileWegItem[],
): UserAppWindow[] {
  return interactables.filter(
    (w) => !remainingItems.some((item) => getWindowsForItem(item, [w]).length > 0),
  );
}

export function deduplicateNewItems(windows: UserAppWindow[]): AppOrFileWegItem[] {
  const seen = new Set<string>();
  const newItems: AppOrFileWegItem[] = [];

  for (const w of windows) {
    const key = w.umid ?? w.process.path?.toString();
    if (!key) continue;
    if (seen.has(key)) continue;
    seen.add(key);

    newItems.push({
      id: crypto.randomUUID(),
      type: WegItemType.AppOrFile,
      displayName: w.appName,
      umid: w.umid ?? null,
      path: w.process.path?.toString() ?? "",
      pinned: false,
      preventPinning: w.preventPinning,
      relaunch: w.relaunch ?? null,
    });
  }

  return newItems;
}

export function insertItemsBeforeSeparator(
  items: WegItem[],
  newItems: AppOrFileWegItem[],
): WegItem[] {
  const separatorRightIdx = items.findIndex((i) => i.id === HARDCODED_SEPARATOR_RIGHT.id);
  return [
    ...items.slice(0, separatorRightIdx),
    ...newItems,
    ...items.slice(separatorRightIdx),
  ];
}

export function removeItemById(items: WegItem[], idToRemove: string): WegItem[] {
  return items.filter((item) => item.id !== idToRemove);
}

export function pinItem(items: WegItem[], id: string): WegItem[] {
  return items.map((item) => (item.id === id ? { ...item, pinned: true } : item));
}

export function unpinItem(items: WegItem[], id: string): WegItem[] {
  return items.map((item) => (item.id === id ? { ...item, pinned: false } : item));
}

export function addModuleIfMissing(
  items: WegItem[],
  type: WegItemType,
  position: "start" | "end",
): WegItem[] {
  if (items.some((i) => i.type === type)) return items;
  const newItem = { id: crypto.randomUUID(), type };
  return position === "start" ? [newItem, ...items] : [...items, newItem];
}

// --- CSS helper functions ---

export function toRgba({ r, g, b, a }: { r: number; g: number; b: number; a: number }): string {
  return `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`;
}

export function toHGradient(
  stops: { r: number; g: number; b: number; a: number }[],
): string {
  return `linear-gradient(to right,${
    stops.map((c, i) => `${toRgba(c)} ${((i / (stops.length - 1)) * 100).toFixed(1)}%`).join(",")
  })`;
}

export function toVGradient(
  stops: { r: number; g: number; b: number; a: number }[],
): string {
  return `linear-gradient(to bottom,${
    stops.map((c, i) => `${toRgba(c)} ${((i / (stops.length - 1)) * 100).toFixed(1)}%`).join(",")
  })`;
}

// --- Geometry helpers ---

interface Rect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export function computeWorkArea(
  monitorRect: Rect,
  tbConfig: { enabled: boolean; position: string; itemSize: number; padding: number; margin: number } | null,
  tbMonitorConfig: { enabled: boolean } | null,
  scaleFactor: number,
): Rect {
  if (!tbConfig?.enabled || !tbMonitorConfig?.enabled) {
    return monitorRect;
  }

  const tbSize = Math.round(
    (tbConfig.itemSize + tbConfig.padding * 2 + tbConfig.margin * 2) * scaleFactor,
  );

  switch (tbConfig.position) {
    case "Top":
      return { ...monitorRect, top: monitorRect.top + tbSize };
    case "Bottom":
      return { ...monitorRect, bottom: monitorRect.bottom - tbSize };
  }

  return monitorRect;
}

export function computeWidgetRect(
  workArea: Rect,
  size: number,
  position: SeelenWegSide,
  isTouchPrimary: boolean,
): { hitboxRect: Rect; webviewRect: Rect } {
  const hitboxRect = { ...workArea };
  const webviewRect = { ...workArea };

  switch (position) {
    case SeelenWegSide.Left:
      hitboxRect.right = hitboxRect.left + size;
      webviewRect.right = isTouchPrimary
        ? hitboxRect.right
        : workArea.right - Math.round((workArea.right - workArea.left) / 2);
      break;
    case SeelenWegSide.Right:
      hitboxRect.left = hitboxRect.right - size;
      webviewRect.left = isTouchPrimary
        ? hitboxRect.left
        : workArea.left + Math.round((workArea.right - workArea.left) / 2);
      break;
    case SeelenWegSide.Top:
      hitboxRect.bottom = hitboxRect.top + size;
      webviewRect.bottom = isTouchPrimary
        ? hitboxRect.bottom
        : workArea.top + Math.round((workArea.bottom - workArea.top) / 2);
      break;
    case SeelenWegSide.Bottom:
      hitboxRect.top = hitboxRect.bottom - size;
      webviewRect.top = isTouchPrimary
        ? hitboxRect.top
        : workArea.bottom - Math.round((workArea.bottom - workArea.top) / 2);
      break;
  }

  return { hitboxRect, webviewRect };
}

export function computeMouseAtEdge(
  box: Rect,
  x: number,
  y: number,
): SeelenWegSide | null {
  if (x < box.left || x > box.right || y < box.top || y > box.bottom) {
    return null;
  }

  if (y === box.top) return SeelenWegSide.Top;
  if (x === box.left) return SeelenWegSide.Left;
  if (y === box.bottom - 1) return SeelenWegSide.Bottom;
  if (x === box.right - 1) return SeelenWegSide.Right;

  return null;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
}

export function computeHiddenState(
  hideMode: string,
  isTouchPrimary: boolean,
  isThisWebviewFocused: boolean,
  isMouseOverEdge: boolean,
  isDockOverlapped: boolean,
): boolean {
  switch (hideMode) {
    case "Never":
      return false;
    case "Always":
      return !isTouchPrimary && !isThisWebviewFocused && !isMouseOverEdge;
    case "OnOverlap":
      return !isTouchPrimary && isDockOverlapped && !isThisWebviewFocused && !isMouseOverEdge;
    default:
      return false;
  }
}

export function windowGradientCSS(
  colors: UserAppWindowColors,
  position: SeelenWegSide,
): string {
  switch (position) {
    case SeelenWegSide.Top:
      return toHGradient(colors.top);
    case SeelenWegSide.Bottom:
      return toHGradient(colors.bottom);
    case SeelenWegSide.Left:
      return toVGradient(colors.left);
    default:
      return toVGradient(colors.right);
  }
}
