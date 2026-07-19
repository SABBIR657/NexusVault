const express = require("express");
const { getTransactions, stockIn, stockOut, transfer } = require("../controllers/transactionController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

const canMove = authorize("super_admin", "inventory_manager", "warehouse_staff");

router.get("/", protect, getTransactions);
router.post("/stock-in", protect, canMove, stockIn);
router.post("/stock-out", protect, canMove, stockOut);
router.post("/transfer", protect, canMove, transfer);

module.exports = router;