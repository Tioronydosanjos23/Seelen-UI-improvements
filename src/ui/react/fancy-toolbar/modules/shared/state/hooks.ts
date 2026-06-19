import { invoke, SeelenCommand, SeelenEvent, subscribe } from "@seelen-ui/lib";
import { useEffect, useState } from "preact/hooks";

export interface Scope<T> {
  fetching: boolean;
  data: T | null;
}

/**
 * Hook to create a lazy state that fetches data on first use
 * and subscribes to events only when needed.
 *
 * Each specific hook calls invoke() directly with a concrete command,
 * which allows TypeScript to infer the return type correctly.
 */
function useLazyState<T>(
  command: SeelenCommand,
  event: SeelenEvent | null,
  fetcher: () => Promise<T>,
): Scope<T> {
  const [scope, setScope] = useState<Scope<T>>({
    fetching: true,
    data: null,
  });

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    if (event) {
      subscribe(event, ({ payload }) => {
        setScope({ fetching: false, data: payload as T });
      }).then((unsub) => {
        unsubscribe = unsub;
      });
    }

    fetcher().then((data) => {
      setScope((prev) => {
        if (prev.fetching) {
          return { fetching: false, data };
        }
        return prev;
      });
    }).catch((error) => {
      console.error(`Failed to fetch data for command ${command}:`, error);
      setScope({ fetching: false, data: null });
    });

    return () => {
      unsubscribe?.();
    };
  }, [command, event]);

  return scope;
}

// Specific hooks for each scope requirement

export function useLazyUser() {
  return useLazyState(
    SeelenCommand.GetUser,
    SeelenEvent.UserChanged,
    () => invoke(SeelenCommand.GetUser),
  );
}

export function useLazyLanguages() {
  return useLazyState(
    SeelenCommand.SystemGetLanguages,
    SeelenEvent.SystemLanguagesChanged,
    () => invoke(SeelenCommand.SystemGetLanguages),
  );
}

export function useLazyImeState() {
  return useLazyState(
    SeelenCommand.SystemGetImeState,
    SeelenEvent.SystemImeStateChanged,
    () => invoke(SeelenCommand.SystemGetImeState),
  );
}

export function useLazyPowerStatus() {
  return useLazyState(
    SeelenCommand.GetPowerStatus,
    SeelenEvent.PowerStatus,
    () => invoke(SeelenCommand.GetPowerStatus),
  );
}

export function useLazyPowerMode() {
  return useLazyState(
    SeelenCommand.GetPowerMode,
    SeelenEvent.PowerMode,
    () => invoke(SeelenCommand.GetPowerMode),
  );
}

export function useLazyBatteries() {
  return useLazyState(
    SeelenCommand.GetBatteries,
    SeelenEvent.BatteriesStatus,
    () => invoke(SeelenCommand.GetBatteries),
  );
}

export function useLazyMediaSessions() {
  return useLazyState(
    SeelenCommand.GetMediaSessions,
    SeelenEvent.MediaSessions,
    () => invoke(SeelenCommand.GetMediaSessions),
  );
}

export function useLazyMediaDevices() {
  return useLazyState(
    SeelenCommand.GetMediaDevices,
    SeelenEvent.MediaDevices,
    () => invoke(SeelenCommand.GetMediaDevices),
  );
}

export function useLazyNetworkAdapters() {
  return useLazyState(
    SeelenCommand.GetNetworkAdapters,
    SeelenEvent.NetworkAdapters,
    () => invoke(SeelenCommand.GetNetworkAdapters),
  );
}

export function useLazyNetworkLocalIp() {
  return useLazyState(
    SeelenCommand.GetNetworkDefaultLocalIp,
    SeelenEvent.NetworkDefaultLocalIp,
    () => invoke(SeelenCommand.GetNetworkDefaultLocalIp),
  );
}

export function useLazyOnline() {
  return useLazyState(
    SeelenCommand.GetNetworkInternetConnection,
    SeelenEvent.NetworkInternetConnection,
    () => invoke(SeelenCommand.GetNetworkInternetConnection),
  );
}

export function useLazyBluetoothDevices() {
  return useLazyState(
    SeelenCommand.GetBluetoothDevices,
    SeelenEvent.BluetoothDevicesChanged,
    () => invoke(SeelenCommand.GetBluetoothDevices),
  );
}

export function useLazyNotifications() {
  return useLazyState(
    SeelenCommand.GetNotifications,
    SeelenEvent.Notifications,
    () => invoke(SeelenCommand.GetNotifications),
  );
}

export function useLazyNotificationsMode() {
  return useLazyState(
    SeelenCommand.GetNotificationsMode,
    SeelenEvent.NotificationsModeChanged,
    () => invoke(SeelenCommand.GetNotificationsMode),
  );
}

export function useLazyDisks() {
  return useLazyState(
    SeelenCommand.GetSystemDisks,
    SeelenEvent.SystemDisksChanged,
    () => invoke(SeelenCommand.GetSystemDisks),
  );
}

export function useLazyNetworkStatistics() {
  return useLazyState(
    SeelenCommand.GetSystemNetwork,
    SeelenEvent.SystemNetworkChanged,
    () => invoke(SeelenCommand.GetSystemNetwork),
  );
}

export function useLazyMemory() {
  return useLazyState(
    SeelenCommand.GetSystemMemory,
    SeelenEvent.SystemMemoryChanged,
    () => invoke(SeelenCommand.GetSystemMemory),
  );
}

export function useLazyCores() {
  return useLazyState(
    SeelenCommand.GetSystemCores,
    SeelenEvent.SystemCoresChanged,
    () => invoke(SeelenCommand.GetSystemCores),
  );
}
