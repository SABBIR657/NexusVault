const express = require("express");
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getCategories);
router.post("/", protect, authorize("super_admin"), createCategory);
router.put("/:id", protect, authorize("super_admin"), updateCategory);
router.delete("/:id", protect, authorize("super_admin"), deleteCategory);

module.exports = router;