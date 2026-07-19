const express = require("express");
const {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require("../controllers/supplierController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getSuppliers);
router.post("/", protect, authorize("super_admin", "inventory_manager"), createSupplier);
router.put("/:id", protect, authorize("super_admin", "inventory_manager"), updateSupplier);
router.delete("/:id", protect, authorize("super_admin"), deleteSupplier);

module.exports = router;