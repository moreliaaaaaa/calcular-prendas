import { Header } from "@/widgets";

export function HeaderBar({
  activeTitle,
  displayName,
  installAvailable,
  onMenu,
  onAddSection,
  onInstall,
  onNew,
}) {
  return (
    <Header
      activeTitle={activeTitle}
      displayName={displayName}
      installAvailable={installAvailable}
      onMenu={onMenu}
      onAddSection={onAddSection}
      onInstall={onInstall}
      onNew={onNew}
    />
  );
}
