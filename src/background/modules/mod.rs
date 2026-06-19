pub mod apps;
pub mod clipboard;
pub mod focus_assist;
pub mod fonts;
pub mod media;
pub mod monitors;
pub mod network;
pub mod notifications;
pub mod power;
pub mod radios;
pub mod start;
pub mod system;
pub mod system_settings;
pub mod system_tray;
pub mod trash_bin;
pub mod user;

#[macro_export]
macro_rules! event_manager {
    ($name:ident, $event:ty) => {
        static CHANNEL: std::sync::LazyLock<(
            crossbeam_channel::Sender<$event>,
            crossbeam_channel::Receiver<$event>,
        )> = std::sync::LazyLock::new(crossbeam_channel::unbounded);

        static SUBSCRIBERS: std::sync::LazyLock<
            parking_lot::RwLock<
                Vec<(
                    String,
                    std::sync::Arc<dyn Fn($event) + Sync + Send + 'static>,
                    u32,
                )>,
            >,
        > = std::sync::LazyLock::new(|| parking_lot::RwLock::new(Vec::new()));

        static THREAD_INIT: std::sync::Once = std::sync::Once::new();

        #[allow(dead_code)]
        impl $name {
            fn _init_thread() {
                THREAD_INIT.call_once(|| {
                    let rx = CHANNEL.1.clone();
                    std::thread::spawn(move || {
                        for event in rx {
                            // Clone Arc callbacks before iterating to avoid deadlock:
                            // If a callback calls subscribe()/unsubscribe(), it needs a write lock.
                            // Holding the read lock during iteration would deadlock on the same thread.
                            let callbacks: Vec<_> = {
                                let guard = SUBSCRIBERS.read();
                                guard.iter().map(|(_, cb, _)| cb.clone()).collect()
                            };
                            for callback in callbacks {
                                callback(event.clone());
                            }
                        }
                    });
                });
            }

            pub fn event_tx() -> crossbeam_channel::Sender<$event> {
                Self::_init_thread();
                CHANNEL.0.clone()
            }

            pub fn send(event: $event) {
                Self::_init_thread();
                if let Err(e) = CHANNEL.0.send(event) {
                    log::error!("Failed to send event: {e}");
                }
            }

            pub fn subscribe<F>(callback: F) -> String
            where
                F: Fn($event) + Sync + Send + 'static,
            {
                let id = uuid::Uuid::new_v4().to_string();
                SUBSCRIBERS
                    .write()
                    .push((id.clone(), std::sync::Arc::new(callback), 0));
                id
            }

            pub fn set_event_handler_priority(id: &str, priority: u32) {
                let mut subscribers = SUBSCRIBERS.write();
                for s in subscribers.iter_mut() {
                    if s.0 == id {
                        s.2 = priority;
                        break;
                    }
                }
                subscribers.sort_by(|a, b| b.2.cmp(&a.2));
            }

            pub fn unsubscribe(id: &str) {
                let mut subscribers = SUBSCRIBERS.write();
                subscribers.retain(|(i, _, _)| i != id);
            }
        }
    };
}

#[macro_export]
macro_rules! tauri_bridge {
    // Form A: All events emit one SeelenEvent with data from an expression.
    // Example: tauri_bridge!(get_clipboard_manager, ClipboardManager =>
    //     SeelenEvent::ClipboardDataChanged, ClipboardManager::instance().get_data());
    ($fn_name:ident, $manager:ty => $seelen_event:expr, $data:expr) => {
        fn $fn_name() -> &'static $manager {
            static TAURI_EVENT_REGISTRATION: std::sync::Once = std::sync::Once::new();
            TAURI_EVENT_REGISTRATION.call_once(|| {
                <$manager>::subscribe(|_| {
                    crate::app::emit_to_webviews($seelen_event, $data);
                });
            });
            <$manager>::instance()
        }
    };

    // Form B: Each event variant maps to a different SeelenEvent with its own data.
    // Supports optional bindings: Variant => ... or Variant(binding) => ...
    // Example: tauri_bridge!(get_system_info, SystemInfo, SystemInfoEvent, {
    //     DisksChanged => SeelenEvent::SystemDisksChanged, &*SystemInfo::instance().last_disks.lock(),
    //     NetworkChanged => SeelenEvent::SystemNetworkChanged, &*SystemInfo::instance().last_networks.lock(),
    // });
    ($fn_name:ident, $manager:ty, $event_ty:ty, {
        $($variant:ident $( ( $($binding:pat),* ) )? => $seelen_event:expr, $data:expr),+ $(,)?
    }) => {
        fn $fn_name() -> &'static $manager {
            static TAURI_EVENT_REGISTRATION: std::sync::Once = std::sync::Once::new();
            TAURI_EVENT_REGISTRATION.call_once(|| {
                <$manager>::subscribe(|event| match event {
                    $($event_ty::$variant $( ( $($binding),* ) )? => {
                        crate::app::emit_to_webviews($seelen_event, $data);
                    },)+
                });
            });
            <$manager>::instance()
        }
    };
}
