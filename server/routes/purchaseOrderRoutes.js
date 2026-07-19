const express = require("express");
const { getPurchaseOrders, createPurchaseOrder, updateStatus } = require("../controllers/purchaseOrderController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

const canManagePOs = authorize("super_admin", "inventory_manager");

router.get("/", protect, getPurchaseOrders);
router.post("/", protect, canManagePOs, createPurchaseOrder);
router.put("/:id/status", protect, canManagePOs, updateStatus);

module.exports = router;