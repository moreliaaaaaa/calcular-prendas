import { Toast } from "@/shared";
import { HeaderBar } from "./HeaderBar.jsx";
import { SideMenuPanel } from "./SideMenuPanel.jsx";
import { WorkspaceContent } from "./WorkspaceContent.jsx";

export function WorkspaceShell({
  activeTitle,
  displayName,
  syncStatus,
  installAvailable,
  menuOpen,
  settingsOpen,
  state,
  active,
  theme,
  user,
  isAdmin,
  adminActivity,
  adminActivityLoading,
  adminActivityError,
  adminActivityUpdatedAt,
  onAdminActivityRefresh,
  toast,
  onMenu,
  onAddSection,
  onSync,
  onInstall,
  onNew,
  onCloseMenu,
  onSettingsOpen,
  onSettingsClose,
  onThemeToggle,
  onDisplayName,
  onLogout,
  actions,
}) {
  if (!state || !active) {
    return (
      <div className="app-container">
        <div className="app-loading" role="status" aria-live="polite">
          Cargando datos...
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="app-container">
        <HeaderBar
          activeTitle={activeTitle}
          displayName={displayName}
          installAvailable={installAvailable}
          onMenu={onMenu}
          onAddSection={onAddSection}
          onInstall={onInstall}
          onNew={onNew}
        />

        <SideMenuPanel
          open={menuOpen}
          settingsOpen={settingsOpen}
          state={state}
          active={active}
          theme={theme}
          user={user}
          syncStatus={syncStatus}
          displayName={displayName}
          isAdmin={isAdmin}
          adminActivity={adminActivity}
          adminActivityLoading={adminActivityLoading}
          adminActivityError={adminActivityError}
          adminActivityUpdatedAt={adminActivityUpdatedAt}
          onAdminActivityRefresh={onAdminActivityRefresh}
          onClose={onCloseMenu}
          onSettingsOpen={onSettingsOpen}
          onSettingsClose={onSettingsClose}
          onSync={onSync}
          onThemeToggle={onThemeToggle}
          onDisplayName={onDisplayName}
          onLogout={onLogout}
          actions={actions}
        />

        <WorkspaceContent active={active} actions={actions} user={user} />
      </div>
      <Toast toast={toast} />
    </>
  );
}
