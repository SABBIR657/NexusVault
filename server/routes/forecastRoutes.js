const express = require("express");
const { getForecast } = require("../controllers/forecastController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:productId", protect, authorize("super_admin", "inventory_manager", "analyst"), getForecast);

module.exports = router;