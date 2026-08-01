const asyncHandler = require("../middleware/asyncHandler");
const User = require("../models/User");

const ALLOWED_ROLES = ["super_admin", "inventory_manager", "warehouse_staff", "supplier", "analyst"];

// @route GET /api/users
// Includes the hashed password explicitly — normally excluded via `select: false`
// on the model, so it has to be requested here on purpose.
const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("+password").sort({ createdAt: -1 });
  res.json(users);
});

// @route PUT /api/users/:id/role  { role }
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  if (!ALLOWED_ROLES.includes(role)) {
    res.status(400);
    throw new Error(`Invalid role. Must be one of: ${ALLOWED_ROLES.join(", ")}`);
  }

  if (req.params.id === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot change your own role");
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  user.role = role;
  await user.save();
  res.json(user);
});

// @route DELETE /api/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot delete your own account");
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  await user.deleteOne();
  res.json({ message: "User deleted" });
});

module.exports = { getUsers, updateUserRole, deleteUser };