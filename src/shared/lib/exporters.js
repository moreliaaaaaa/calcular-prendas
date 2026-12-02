import {
  calcSection,
  effectivePrice,
  formatCurrency,
  formatNumber,
  inheritedPrice,
} from "./calculations.js";
import {
  sanitizeOperationLabels,
  sanitizeSectionLabels,
} from "./store.js";

function csvValue(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function csvLine(values) {
  return values.map(csvValue).join(",");
}

function fileSafeName(value, fallback = "operacion") {
  const name = String(value || fallback)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return name || fallback;
}

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function pageWidth(doc) {
  return doc.internal.pageSize.getWidth();
}

function pageHeight(doc) {
  return doc.internal.pageSize.getHeight();
}

function ensureSpace(doc, y, needed = 60) {
  if (y + needed <= pageHeight(doc) - 44) return y;
  doc.addPage();
  return 48;
}

function drawHeader(doc, operation) {
  doc.setFillColor(48, 74, 191);
  doc.rect(0, 0, pageWidth(doc), 54, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Morelia - cuenta detallada", 40, 34);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(operation?.name || "Operacion", pageWidth(doc) - 40, 22, {
    align: "right",
  });
  doc.text(new Date().toLocaleString(), pageWidth(doc) - 40, 38, {
    align: "right",
  });
  doc.setTextColor(22, 31, 67);
}

function drawSectionTitle(doc, text, y) {
  const nextY = ensureSpace(doc, y, 34);
  doc.setFillColor(230, 237, 255);
  doc.roundedRect(40, nextY, pageWidth(doc) - 80, 24, 6, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(35, 54, 125);
  doc.text(text || "Bloque", 52, nextY + 16);
  return nextY + 34;
}

function drawTable(doc, autoTable, options) {
  autoTable(doc, {
    theme: "grid",
    margin: { left: 40, right: 40 },
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 5,
      lineColor: [188, 202, 245],
      lineWidth: 0.6,
      textColor: [22, 31, 67],
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [48, 74, 191],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center",
    },
    alternateRowStyles: {
      fillColor: [248, 250, 255],
    },
    bodyStyles: {
      valign: "middle",
    },
    didDrawPage: () => {
      const currentPage = doc.internal.getNumberOfPages();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(106, 118, 158);
      doc.text(`Pagina ${currentPage}`, pageWidth(doc) - 40, pageHeight(doc) - 20, {
        align: "right",
      });
    },
    ...options,
  });

  return doc.lastAutoTable.finalY + 16;
}

function sectionSummaryRows(labels, totals, user) {
  const rows = [
    [labels.totalGarments, formatNumber(totals.qty, user)],
    [labels.totalPrice, formatCurrency(totals.total, user)],
  ];

  if (totals.extra > 0) rows.push([labels.extra, formatCurrency(totals.extra, user)]);
  if (totals.advance > 0) rows.push([labels.advance, formatCurrency(totals.advance, user)]);
  if (totals.extra > 0 || totals.advance > 0) {
    rows.push([labels.balance, formatCurrency(totals.balance, user)]);
  }

  return rows;
}

export function exportOperationCsv(operation, user = null) {
  const operationLabels = sanitizeOperationLabels(operation?.labels);
  const rows = [
    ["Operacion", operation?.name || ""],
    ["Exportado", new Date().toLocaleString()],
    [],
  ];

  rows.push(["Calculadora de prendas"]);

  operation.sections.forEach((section) => {
      const labels = sanitizeSectionLabels(section.labels);
      const fallbackPrice = inheritedPrice(section.rows);
      const totals = calcSection(section.rows, section.advance, section.extra);

      rows.push([]);
      rows.push(["Bloque", section.label]);
      rows.push(["Talla", labels.qty, "Precio", "Subtotal"]);

      section.rows.forEach((row) => {
        const price = effectivePrice(row, fallbackPrice);
        rows.push([
          row.size,
          formatNumber(row.qty, user),
          formatCurrency(price, user),
          formatCurrency(row.qty * price, user),
        ]);
      });

      rows.push([labels.totalGarments, formatNumber(totals.qty, user)]);
      rows.push([labels.totalPrice, formatCurrency(totals.total, user)]);
      if (totals.extra > 0) rows.push([labels.extra, formatCurrency(totals.extra, user)]);
      if (totals.advance > 0) rows.push([labels.advance, formatCurrency(totals.advance, user)]);
      if (totals.extra > 0 || totals.advance > 0) {
        rows.push([labels.balance, formatCurrency(totals.balance, user)]);
      }
    });

  const grand = operation.sections.reduce(
      (acc, section) => {
        const totals = calcSection(section.rows, section.advance, section.extra);
        acc.qty += totals.qty;
        acc.total += totals.total;
        acc.extra += totals.extra;
        acc.advance += totals.advance;
        acc.balance += totals.balance;
        return acc;
      },
      { qty: 0, total: 0, extra: 0, advance: 0, balance: 0 },
    );

    rows.push([]);
  rows.push([operationLabels.sumTotal, formatCurrency(grand.total, user)]);
  if (grand.extra > 0) rows.push([operationLabels.extraTotal, formatCurrency(grand.extra, user)]);
  if (grand.advance > 0) {
    rows.push([operationLabels.advanceTotal, formatCurrency(grand.advance, user)]);
    }
    if (grand.extra > 0 || grand.advance > 0) {
    rows.push([operationLabels.balanceTotal, formatCurrency(grand.balance, user)]);
    }
  rows.push([operationLabels.totalGarments, formatNumber(grand.qty, user)]);
  const csv = `\uFEFF${rows.map(csvLine).join("\r\n")}`;
  const suffix = "prendas";
  const filename = `${fileSafeName(`${operation?.name || "operacion"}-${suffix}`)}.csv`;

  downloadTextFile(filename, csv, "text/csv;charset=utf-8");
}

export async function exportOperationPdf(operation, user = null) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable = autoTableModule.default || autoTableModule.autoTable;
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const operationLabels = sanitizeOperationLabels(operation?.labels);
  let y = 76;

  drawHeader(doc, operation);
  y = drawSectionTitle(doc, "Calculadora de prendas", y);

  operation.sections.forEach((section) => {
      const labels = sanitizeSectionLabels(section.labels);
      const fallbackPrice = inheritedPrice(section.rows);
      const totals = calcSection(section.rows, section.advance, section.extra);
      const body = section.rows.map((row) => {
        const price = effectivePrice(row, fallbackPrice);
        return [
          row.size,
          formatNumber(row.qty, user),
          formatCurrency(price, user),
          formatCurrency(row.qty * price, user),
        ];
      });

      y = drawSectionTitle(doc, section.label, y);
      y = drawTable(doc, autoTable, {
        startY: y,
        head: [["Talla", labels.qty, "Precio", "Subtotal"]],
        body,
        columnStyles: {
          0: { halign: "center", cellWidth: 95 },
          1: { halign: "right", cellWidth: 95 },
          2: { halign: "right", cellWidth: 130 },
          3: { halign: "right" },
        },
      });

      y = drawTable(doc, autoTable, {
        startY: ensureSpace(doc, y, 80),
        head: [["Resumen del bloque", "Monto"]],
        body: sectionSummaryRows(labels, totals, user),
        columnStyles: {
          0: { fontStyle: "bold" },
          1: { halign: "right", fontStyle: "bold" },
        },
      });
    });

  const grand = operation.sections.reduce(
      (acc, section) => {
        const totals = calcSection(section.rows, section.advance, section.extra);
        acc.qty += totals.qty;
        acc.total += totals.total;
        acc.extra += totals.extra;
        acc.advance += totals.advance;
        acc.balance += totals.balance;
        return acc;
      },
      { qty: 0, total: 0, extra: 0, advance: 0, balance: 0 },
    );
    const grandRows = [
      [operationLabels.sumTotal, formatCurrency(grand.total, user)],
    ];

    if (grand.extra > 0) grandRows.push([operationLabels.extraTotal, formatCurrency(grand.extra, user)]);
  if (grand.advance > 0) {
      grandRows.push([operationLabels.advanceTotal, formatCurrency(grand.advance, user)]);
    }
    if (grand.extra > 0 || grand.advance > 0) {
      grandRows.push([operationLabels.balanceTotal, formatCurrency(grand.balance, user)]);
    }
    grandRows.push([operationLabels.totalGarments, formatNumber(grand.qty, user)]);

    y = drawSectionTitle(doc, "Resumen general", y);
    y = drawTable(doc, autoTable, {
      startY: y,
      head: [["Concepto", "Total"]],
      body: grandRows,
      headStyles: {
        fillColor: [22, 163, 74],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { fontStyle: "bold" },
        1: { halign: "right", fontStyle: "bold" },
      },
    });
  const suffix = "prendas";
  doc.save(`${fileSafeName(`${operation?.name || "morelia-cuenta"}-${suffix}`)}.pdf`);
}
