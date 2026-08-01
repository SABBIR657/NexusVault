const express = require("express");
const { getKpis, getDeadStock } = require("../controllers/analyticsController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
const canView = authorize("super_admin", "inventory_manager", "analyst");

router.get("/kpis", protect, canView, getKpis);
router.get("/dead-stock", protect, canView, getDeadStock);

module.exports = router;