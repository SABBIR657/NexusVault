const express = require("express");
const { exportStockPdf, exportStockExcel } = require("../controllers/reportController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
const canView = authorize("super_admin", "inventory_manager", "analyst");

router.get("/stock/pdf", protect, canView, exportStockPdf);
router.get("/stock/excel", protect, canView, exportStockExcel);

module.exports = router;