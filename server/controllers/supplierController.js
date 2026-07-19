const asyncHandler = require("../middleware/asyncHandler");
const Supplier = require("../models/Supplier");

const getSuppliers = asyncHandler(async (req, res) => {
  const suppliers = await Supplier.find().sort({ name: 1 });
  res.json(suppliers);
});

const createSupplier = asyncHandler(async (req, res) => {
  const { name, contactEmail, contactPhone, leadTimeDays, rating } = req.body;
  const supplier = await Supplier.create({ name, contactEmail, contactPhone, leadTimeDays, rating });
  res.status(201).json(supplier);
});

const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) {
    res.status(404);
    throw new Error("Supplier not found");
  }
  ["name", "contactEmail", "contactPhone", "leadTimeDays", "rating"].forEach((field) => {
    if (req.body[field] !== undefined) supplier[field] = req.body[field];
  });
  const updated = await supplier.save();
  res.json(updated);
});

const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) {
    res.status(404);
    throw new Error("Supplier not found");
  }
  await supplier.deleteOne();
  res.json({ message: "Supplier deleted" });
});

module.exports = { getSuppliers, createSupplier, updateSupplier, deleteSupplier };