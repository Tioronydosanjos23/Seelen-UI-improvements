<script lang="ts">
  import { invoke, SeelenCommand, Widget } from "@seelen-ui/lib";
  import Icon from "libs/ui/svelte/components/Icon/Icon.svelte";
  import { state } from "./state.svelte";
  import { t } from "./i18n";

  $effect(() => {
    Widget.getCurrent().ready();
  });

  function onKeyboardClick(id: string, handle: string) {
    invoke(SeelenCommand.SystemSetKeyboardLayout, {
      id,
      handle,
    });
  }

  function openKeyboardSettings() {
    invoke(SeelenCommand.OpenFile, { path: "ms-settings:keyboard" });
  }

  function handleError(error: unknown) {
    console.error("[Keyboard Selector]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Keyboard Selector Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div class={["slu-std-popover", "keyboard-selector"]}>
  <div class="keyboard-selector-header">{$t("title")}</div>
  <div class="keyboard-selector-body">
    {#each state.langs as lang, li}
      {#each lang.keyboardLayouts as keyboard, ki (`${li}-${keyboard.handle}-${ki}`)}
        <button
          class="layout"
          class:layout-active={keyboard.active}
          onclick={() => onKeyboardClick(keyboard.id, keyboard.handle)}
        >
          <div class="layout-icon">
            <Icon iconName="FaRegKeyboard" />
          </div>
          <div class="layout-info">
            <span class="layout-lang">
              {lang.name}
            </span>
            <span class="layout-keyboard">
              {keyboard.displayName}
            </span>
          </div>
        </button>
      {/each}
    {/each}
  </div>
  <div class="keyboard-selector-footer">
    <button data-skin="transparent" onclick={openKeyboardSettings}>
      {$t("more")}
    </button>
  </div>
</div>
</svelte:boundary>
