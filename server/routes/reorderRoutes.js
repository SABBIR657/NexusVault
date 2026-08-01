const express = require("express");
const { suggestReorderPoint, applyReorderPoint } = require("../controllers/reorderController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

const canManage = authorize("super_admin", "inventory_manager");

router.get("/:productId/suggest", protect, canManage, suggestReorderPoint);
router.put("/:productId/apply", protect, canManage, applyReorderPoint);

module.exports = router;