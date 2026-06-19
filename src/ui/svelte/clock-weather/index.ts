import { mount } from "svelte";
import App from "./app.svelte";
import { Widget } from "@seelen-ui/lib";

import "@seelen-ui/lib/styles/reset.css";

await Widget.self.init({
  autoSizeByContent: document.getElementById("root")!,
});

mount(App, {
  target: document.getElementById("root")!,
});
