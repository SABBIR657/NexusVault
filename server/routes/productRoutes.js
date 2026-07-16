const express = require("express");
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getProducts);
router.get("/:id", protect, getProductById);
router.post("/", protect, authorize("super_admin", "inventory_manager"), createProduct);
router.put("/:id", protect, authorize("super_admin", "inventory_manager"), updateProduct);
router.delete("/:id", protect, authorize("super_admin", "inventory_manager"), deleteProduct);

module.exports = router;