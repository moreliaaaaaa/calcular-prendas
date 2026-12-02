import { useCallback, useMemo, useState } from "react";
import { useAdminActivity } from "@/app/hooks/useAdminActivity.js";
import { useAuthController } from "@/app/hooks/useAuthController.js";
import { useCalculatorActions } from "@/app/hooks/useCalculatorActions.js";
import { useInstallPrompt } from "@/app/hooks/useInstallPrompt.js";
import { useRemoteStateSync } from "@/app/hooks/useRemoteStateSync.js";
import { useToast } from "@/app/hooks/useToast.js";
import { useUserActivityHeartbeat } from "@/app/hooks/useUserActivityHeartbeat.js";
import { useTheme } from "@/shared";
import {
  DEFAULT_SECTION_TITLES,
  createOperation,
  createSection,
} from "@/shared/lib/store.js";

export function useAppController() {
  const [theme, setTheme] = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { toast, showToast } = useToast();

  const {
    user,
    authReady,
    authMessage,
    authMessageType,
    authLoading,
    passwordRecoveryMode,
    requiresAuth,
    displayName,
    isAdmin,
    login,
    signup,
    recoverPassword,
    updatePassword,
    updateDisplayName,
    logout,
  } = useAuthController({ showToast });

  const { state, active, syncStatus, saveState, persistRemote } =
    useRemoteStateSync({
      authReady,
      requiresAuth,
      user,
    });

  useUserActivityHeartbeat({
    authReady,
    displayName,
    user,
  });

  const {
    adminActivity,
    adminActivityLoading,
    adminActivityError,
    adminActivityUpdatedAt,
    loadAdminActivity,
  } = useAdminActivity({ authReady, isAdmin });

  const { installPrompt, installApp } = useInstallPrompt({ showToast });

  const actions = useCalculatorActions({
    active,
    saveState,
    showToast,
    state,
    setMenuOpen,
    user,
  });

  const activeTitle = useMemo(() => {
    if (!active) return "";

    return active.name;
  }, [active]);

  const addSectionOrBlock = useCallback(() => {
    saveState((draft) => {
      const operation =
        draft.operations.find((item) => item.id === draft.activeId) ||
        draft.operations[0];
      operation.sections.push(
        createSection(
          `${DEFAULT_SECTION_TITLES.generic} ${operation.sections.length + 1}`,
        ),
      );
    });
    showToast("Bloque agregado", "success");
  }, [saveState, showToast]);

  const createNew = useCallback(() => {
    saveState((draft) => {
      const operation = createOperation(null, {
        kids: [{ size: "", qty: 0, price: 0, priceManual: false }],
        adults: [{ size: "", qty: 0, price: 0, priceManual: false }],
      });
      draft.operations.push(operation);
      draft.activeId = operation.id;
    });
    showToast("Operación creada", "success");
  }, [saveState, showToast]);

  const syncNow = useCallback(() => {
    if (!state) return;
    void persistRemote(state, true);
    showToast("Sincronización solicitada", "success");
  }, [persistRemote, showToast, state]);

  return {
    theme,
    setTheme,
    user,
    authReady,
    authMessage,
    authMessageType,
    authLoading,
    passwordRecoveryMode,
    state,
    active,
    activeTitle,
    requiresAuth,
    displayName,
    isAdmin,
    menuOpen,
    settingsOpen,
    toast,
    adminActivity,
    adminActivityLoading,
    adminActivityError,
    adminActivityUpdatedAt,
    loadAdminActivity,
    syncStatus,
    installPrompt,
    actions,
    persistRemote,
    showToast,
    login,
    signup,
    recoverPassword,
    updatePassword,
    addSectionOrBlock,
    createNew,
    updateDisplayName,
    logout,
    syncNow,
    installApp,
    setMenuOpen,
    setSettingsOpen,
  };
}
