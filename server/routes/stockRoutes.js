const express = require("express");
const { getStock, getStockByProduct, createStock, updateStock } = require("../controllers/stockController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getStock);
router.get("/product/:productId", protect, getStockByProduct);
router.post("/", protect, authorize("super_admin", "inventory_manager"), createStock);
router.put("/:id", protect, authorize("super_admin", "inventory_manager"), updateStock);

module.exports = router;