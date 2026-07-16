const asyncHandler = require("../middleware/asyncHandler");
const Warehouse = require("../models/Warehouse");

// @route GET /api/warehouses
const getWarehouses = asyncHandler(async (req, res) => {
  const warehouses = await Warehouse.find().sort({ name: 1 });
  res.json(warehouses);
});

// @route POST /api/warehouses
const createWarehouse = asyncHandler(async (req, res) => {
  const { name, location, capacity } = req.body;
  const warehouse = await Warehouse.create({ name, location, capacity });
  res.status(201).json(warehouse);
});

// @route PUT /api/warehouses/:id
const updateWarehouse = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.findById(req.params.id);
  if (!warehouse) {
    res.status(404);
    throw new Error("Warehouse not found");
  }
  warehouse.name = req.body.name ?? warehouse.name;
  warehouse.location = req.body.location ?? warehouse.location;
  warehouse.capacity = req.body.capacity ?? warehouse.capacity;
  const updated = await warehouse.save();
  res.json(updated);
});

// @route DELETE /api/warehouses/:id
const deleteWarehouse = asyncHandler(async (req, res) => {
  const warehouse = await Warehouse.findById(req.params.id);
  if (!warehouse) {
    res.status(404);
    throw new Error("Warehouse not found");
  }
  await warehouse.deleteOne();
  res.json({ message: "Warehouse deleted" });
});

module.exports = { getWarehouses, createWarehouse, updateWarehouse, deleteWarehouse };