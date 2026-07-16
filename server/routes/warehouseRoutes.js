const express = require("express");
const {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
} = require("../controllers/warehouseController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getWarehouses);
router.post("/", protect, authorize("super_admin"), createWarehouse);
router.put("/:id", protect, authorize("super_admin"), updateWarehouse);
router.delete("/:id", protect, authorize("super_admin"), deleteWarehouse);

module.exports = router;