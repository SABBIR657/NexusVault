const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");
const asyncHandler = require("../middleware/asyncHandler");
const Stock = require("../models/Stock");

async function getStockReportData() {
  const stock = await Stock.find()
    .populate("product", "sku name unitPrice reorderPoint")
    .populate("warehouse", "name")
    .sort({ quantity: 1 });
  return stock.filter((s) => s.product && s.warehouse);
}

const exportStockPdf = asyncHandler(async (req, res) => {
  const stock = await getStockReportData();

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=stock-report.pdf");

  const doc = new PDFDocument({ margin: 40, size: "A4" });
  doc.pipe(res);

  doc.fontSize(18).fillColor("#1F3864").text("AIMS Stock Report", { align: "center" });
  doc.fontSize(9).fillColor("#555555").text(`Generated: ${new Date().toLocaleString()}`, { align: "center" });
  doc.moveDown(1.2);

  const colX = { sku: 40, name: 120, warehouse: 280, qty: 380, reorder: 440, value: 500 };

  const drawHeader = () => {
    const y = doc.y;
    doc.rect(40, y, 515, 18).fill("#1F3864");
    doc.fillColor("#FFFFFF").fontSize(9)
      .text("SKU", colX.sku, y + 5)
      .text("Name", colX.name, y + 5)
      .text("Warehouse", colX.warehouse, y + 5)
      .text("Qty", colX.qty, y + 5)
      .text("Reorder", colX.reorder, y + 5)
      .text("Value", colX.value, y + 5);
    doc.moveDown(1.3);
  };

  drawHeader();
  doc.fillColor("#12161C").fontSize(8.5);

  stock.forEach((s) => {
    if (doc.y > 760) {
      doc.addPage();
      drawHeader();
      doc.fillColor("#12161C").fontSize(8.5);
    }
    const rowY = doc.y;
    const value = (s.quantity * (s.product.unitPrice || 0)).toFixed(2);
    doc.text(s.product.sku, colX.sku, rowY, { width: 75 })
      .text(s.product.name, colX.name, rowY, { width: 155 })
      .text(s.warehouse.name, colX.warehouse, rowY, { width: 95 })
      .text(String(s.quantity), colX.qty, rowY, { width: 55 })
      .text(String(s.product.reorderPoint), colX.reorder, rowY, { width: 55 })
      .text(`$${value}`, colX.value, rowY, { width: 60 });
    doc.moveDown(0.9);
  });

  doc.end();
});

const exportStockExcel = asyncHandler(async (req, res) => {
  const stock = await getStockReportData();

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Stock Report");

  sheet.columns = [
    { header: "SKU", key: "sku", width: 16 },
    { header: "Product Name", key: "name", width: 28 },
    { header: "Warehouse", key: "warehouse", width: 20 },
    { header: "Quantity", key: "quantity", width: 12 },
    { header: "Reorder Point", key: "reorderPoint", width: 14 },
    { header: "Unit Price", key: "unitPrice", width: 12 },
    { header: "Stock Value", key: "value", width: 14 },
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F3864" } };

  stock.forEach((s) => {
    sheet.addRow({
      sku: s.product.sku,
      name: s.product.name,
      warehouse: s.warehouse.name,
      quantity: s.quantity,
      reorderPoint: s.product.reorderPoint,
      unitPrice: s.product.unitPrice,
      value: +(s.quantity * (s.product.unitPrice || 0)).toFixed(2),
    });
  });

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=stock-report.xlsx");

  await workbook.xlsx.write(res);
  res.end();
});

module.exports = { exportStockPdf, exportStockExcel };