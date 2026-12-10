import { useMemo, useState } from "react";
import { getUiText } from "@/app/lib/auth.js";
import { toNumber } from "@/shared/lib/calculations.js";
import { exportOperationCsv, exportOperationPdf } from "@/shared/lib/exporters.js";
import {
  DEFAULT_OPERATION_LABELS,
  DEFAULT_SECTION_LABELS,
  sanitizeOperationLabels,
  sanitizeSectionLabels,
} from "@/shared/lib/store.js";

export function useCalculatorActions({
  active,
  saveState,
  showToast,
  state,
  setMenuOpen,
  user,
}) {
  const [undoRows, setUndoRows] = useState({});

  return useMemo(() => ({
    selectOperation(operationId) {
      saveState((draft) => {
        draft.activeId = operationId;
      });
      setMenuOpen(false);
    },
    renameOperation(operationId, nextName = "") {
      const operation = state?.operations.find((item) => item.id === operationId);
      const name = nextName || window.prompt("Editar nombre de operacion", operation?.name || "");
      if (!name?.trim()) return;
      saveState((draft) => {
        const item = draft.operations.find((entry) => entry.id === operationId);
        if (item) item.name = name.trim();
      });
      showToast("Operacion renombrada", "success");
    },
    deleteOperation(operationId) {
      const operation = state?.operations.find((item) => item.id === operationId);
      if (operation && state.operations.length > 1) {
        setUndoRows((current) => {
          const next = { ...current };
          operation.sections.forEach((section) => delete next[section.id]);
          return next;
        });
      }
      saveState((draft) => {
        if (draft.operations.length <= 1) {
          showToast("No puedes eliminar la unica operacion", "error");
          return;
        }
        const operation = draft.operations.find((item) => item.id === operationId);
        if (!operation) return;
        draft.deletedOperations.unshift(operation);
        draft.operations = draft.operations.filter((item) => item.id !== operationId);
        if (draft.activeId === operationId) draft.activeId = draft.operations[0].id;
      });
      showToast("Operacion eliminada", "success");
    },
    restoreOperation(operationId) {
      saveState((draft) => {
        const index = draft.deletedOperations.findIndex((item) => item.id === operationId);
        if (index === -1) return;
        const [operation] = draft.deletedOperations.splice(index, 1);
        draft.operations.push(operation);
        draft.activeId = operation.id;
      });
      showToast("Operacion restaurada", "success");
    },
    purgeOperation(operationId) {
      if (!window.confirm("Eliminar definitivamente esta operacion?")) return;
      saveState((draft) => {
        draft.deletedOperations = draft.deletedOperations.filter((item) => item.id !== operationId);
      });
    },
    exportActiveCsv() {
      if (!active) return;
      exportOperationCsv(active, user);
      showToast("CSV exportado", "success");
    },
    async exportActivePdf() {
      if (!active) return;
      setMenuOpen(false);
      try {
        await exportOperationPdf(active, user);
        showToast("PDF exportado", "success");
      } catch (error) {
        console.error("No se pudo exportar el PDF:", error);
        showToast("No se pudo exportar el PDF", "error");
      }
    },
    updateGarmentRow(sectionId, index, field, rawValue) {
      saveState((draft) => {
        const section = (draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0])?.sections.find((item) => item.id === sectionId);
        const row = section?.rows[index];
        if (!row) return;
        if (field === "size") {
          row.size = String(rawValue).trim();
          return;
        }
        if (field === "price" && String(rawValue).trim() === "") {
          row.price = 0;
          row.priceManual = false;
          return;
        }
        let value = toNumber(rawValue);
        if (field === "qty") value = Math.min(Math.floor(value), 9999);
        if (field === "price") {
          value = Math.min(Math.round(value * 100) / 100, 999999);
          row.priceManual = true;
        }
        row[field] = value;
      });
    },
    deleteSection(sectionId) {
      const operation =
        active ||
        state?.operations.find((item) => item.id === state?.activeId) ||
        state?.operations[0];
      if (operation?.sections.length > 1) {
        setUndoRows((current) => {
          if (!current[sectionId]) return current;
          const next = { ...current };
          delete next[sectionId];
          return next;
        });
      }
      saveState((draft) => {
        const targetOperation = draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0];
        if (targetOperation.sections.length <= 1) {
          showToast("No puedes eliminar el unico bloque", "error");
          return;
        }
        targetOperation.sections = targetOperation.sections.filter((section) => section.id !== sectionId);
      });
    },
    addGarmentRow(sectionId) {
      saveState((draft) => {
        const operation = draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0];
        const section = operation.sections.find((item) => item.id === sectionId);
        section?.rows.push({ size: "", qty: 0, price: 0, priceManual: false });
      });
    },
    deleteGarmentRow(sectionId, index) {
      const operation =
        active ||
        state?.operations.find((item) => item.id === state?.activeId) ||
        state?.operations[0];
      const section = operation?.sections.find((item) => item.id === sectionId);
      const row = section?.rows[index];
      if (!operation || !row) return;

      const deletedRow = { ...row };
      const operationId = operation.id;

      setUndoRows((current) => ({
        ...current,
        [sectionId]: [
          ...(current[sectionId] || []),
          { deletedRow, index, operationId },
        ],
      }));
      saveState((draft) => {
        const targetOperation = draft.operations.find((item) => item.id === operationId);
        const targetSection = targetOperation?.sections.find((item) => item.id === sectionId);
        if (!targetSection) return;
        targetSection.rows.splice(index, 1);
        if (!targetSection.rows.length) {
          targetSection.rows.push({ size: "", qty: 0, price: 0, priceManual: false });
        }
      });
      showToast(getUiText("uiGarmentRowDeleted", user), "success");
    },
    hasUndoGarmentRow(sectionId) {
      return Boolean(undoRows[sectionId]?.length);
    },
    undoGarmentRow(sectionId) {
      const sectionUndoStack = undoRows[sectionId];
      const undoEntry = sectionUndoStack?.[sectionUndoStack.length - 1];
      if (!undoEntry) return;

      const currentOperation = state?.operations.find(
        (item) => item.id === undoEntry.operationId,
      );
      const currentSection = currentOperation?.sections.find(
        (item) => item.id === sectionId,
      );
      if (!currentSection) {
        setUndoRows((current) => {
          const next = { ...current };
          delete next[sectionId];
          return next;
        });
        showToast(getUiText("uiRowRestoreError", user), "error");
        return;
      }

      saveState((draft) => {
        const targetOperation = draft.operations.find(
          (item) => item.id === undoEntry.operationId,
        );
        const targetSection = targetOperation?.sections.find(
          (item) => item.id === sectionId,
        );
        if (!targetSection) return;

        if (
          targetSection.rows.length === 1 &&
          targetSection.rows[0].size === "" &&
          targetSection.rows[0].qty === 0 &&
          targetSection.rows[0].price === 0 &&
          !targetSection.rows[0].priceManual
        ) {
          targetSection.rows.splice(0, 1);
        }

        targetSection.rows.splice(
          Math.min(undoEntry.index, targetSection.rows.length),
          0,
          undoEntry.deletedRow,
        );
      });
      setUndoRows((current) => {
        const next = { ...current };
        const remainingEntries = (current[sectionId] || []).slice(0, -1);
        if (remainingEntries.length) {
          next[sectionId] = remainingEntries;
        } else {
          delete next[sectionId];
        }
        return next;
      });
      showToast(getUiText("uiGarmentRowRestored", user), "success");
    },
    renameSection(sectionId, nextName = "") {
      const section = active?.sections.find((item) => item.id === sectionId);
      const next = nextName || window.prompt("Editar nombre de prenda", section?.label || "");
      if (!next?.trim()) return;
      saveState((draft) => {
        const operation = draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0];
        const target = operation.sections.find((item) => item.id === sectionId);
        if (target) target.label = next.trim();
      });
    },
    updateSectionLabel(sectionId, key, value) {
      if (!DEFAULT_SECTION_LABELS[key]) return;
      saveState((draft) => {
        const operation = draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0];
        const section = operation.sections.find((item) => item.id === sectionId);
        if (!section) return;
        section.labels = sanitizeSectionLabels(section.labels);
        section.labels[key] = value;
      });
    },
    updateSectionAdvance(sectionId, rawValue) {
      saveState((draft) => {
        const operation = draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0];
        const section = operation.sections.find((item) => item.id === sectionId);
        if (!section) return;
        section.advance = Math.min(Math.round(toNumber(rawValue) * 100) / 100, 999999999);
      });
    },
    updateSectionExtra(sectionId, rawValue) {
      saveState((draft) => {
        const operation = draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0];
        const section = operation.sections.find((item) => item.id === sectionId);
        if (!section) return;
        section.extra = Math.min(Math.round(toNumber(rawValue) * 100) / 100, 999999999);
      });
    },
    updateOperationLabel(key, value) {
      if (!DEFAULT_OPERATION_LABELS[key]) return;
      saveState((draft) => {
        const operation = draft.operations.find((item) => item.id === draft.activeId) || draft.operations[0];
        operation.labels = sanitizeOperationLabels(operation.labels);
        operation.labels[key] = value;
      });
    },
  }), [active, saveState, showToast, state, setMenuOpen, setUndoRows, undoRows, user]);
}
