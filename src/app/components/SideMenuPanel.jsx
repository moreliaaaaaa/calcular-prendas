import { SideMenu } from "@/widgets";

export function SideMenuPanel({
  open,
  settingsOpen,
  state,
  active,
  theme,
  user,
  syncStatus,
  displayName,
  isAdmin,
  adminActivity,
  adminActivityLoading,
  adminActivityError,
  adminActivityUpdatedAt,
  onAdminActivityRefresh,
  onClose,
  onSettingsOpen,
  onSettingsClose,
  onSync,
  onThemeToggle,
  onDisplayName,
  onLogout,
  actions,
}) {
  return (
    <SideMenu
      open={open}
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
      onClose={onClose}
      onSettingsOpen={onSettingsOpen}
      onSettingsClose={onSettingsClose}
      onSync={onSync}
      onThemeToggle={onThemeToggle}
      onDisplayName={onDisplayName}
      onLogout={onLogout}
      actions={actions}
    />
  );
}
