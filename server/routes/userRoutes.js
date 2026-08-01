const express = require("express");
const { getUsers, updateUserRole, deleteUser } = require("../controllers/userController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, authorize("super_admin"), getUsers);
router.put("/:id/role", protect, authorize("super_admin"), updateUserRole);
router.delete("/:id", protect, authorize("super_admin"), deleteUser);

module.exports = router;