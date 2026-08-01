const express = require("express");
const { getAlerts, resolveAlert, scanProductAnomalies, scanLowStock } = require("../controllers/alertController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
const canManage = authorize("super_admin", "inventory_manager");

router.get("/", protect, getAlerts);
router.put("/:id/resolve", protect, canManage, resolveAlert);
router.post("/scan/:productId", protect, canManage, scanProductAnomalies);
router.post("/scan-low-stock", protect, canManage, scanLowStock);

module.exports = router;