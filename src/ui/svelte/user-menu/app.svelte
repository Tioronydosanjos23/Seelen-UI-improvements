<script lang="ts">
  import { globalState } from "./state/mod.svelte";
  import { invoke, SeelenCommand, Widget } from "@seelen-ui/lib";
  import Icon from "libs/ui/svelte/components/Icon/Icon.svelte";
  import type { FolderType } from "@seelen-ui/lib/types";
  import { t } from "./i18n";
  import UserProfile from "./components/UserProfile.svelte";
  import UserFolder from "./components/UserFolder.svelte";
  import { path } from "@tauri-apps/api";
  import { knownFolders } from "./state/knownFolders.svelte";

  $effect(() => {
    Widget.getCurrent().ready();
  });

  async function openInstallationFolder() {
    invoke(SeelenCommand.OpenFile, { path: await path.appDataDir() });
  }

  async function openLogFolder() {
    invoke(SeelenCommand.OpenFile, { path: await path.appLogDir() });
  }

  function handleError(error: unknown) {
    console.error("[User Menu]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">User Menu Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
      </div>
    </div>
  {/snippet}

<div class="slu-std-popover user-popup">
  <UserProfile user={globalState.user} />

  <hr />
  <span class="user-label">{$t("folders.title")}</span>
  {#each Object.entries(knownFolders.value) as folder (folder[0])}
    <UserFolder type={folder[0] as FolderType} {...folder[1]} />
  {/each}

  <hr />
  <span class="user-label">{$t("seelen_options.title")}</span>
  <div class="user-seelen-options">
    <button class="user-seelen-option-item" onclick={openInstallationFolder}>
      <Icon iconName="TbFolderCog" />
      <span class="user-seelen-option-item-title">
        {$t("seelen_options.open_installation_folder")}
      </span>
    </button>
    <button class="user-seelen-option-item" onclick={openLogFolder}>
      <Icon iconName="TbLogs" />
      <span class="user-seelen-option-item-title">
        {$t("seelen_options.open_log_folder")}
      </span>
    </button>
  </div>
</div>
</svelte:boundary>
