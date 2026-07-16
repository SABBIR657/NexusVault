// Central place that requires every model once, so all schemas are registered
// with Mongoose before any controller tries to .populate() a ref to them —
// regardless of which route happens to run first.
require("./User");
require("./Category");
require("./Supplier");
require("./Warehouse");
require("./Product");
require("./Stock");
require("./Transaction");
require("./PurchaseOrder");
require("./Forecast");
require("./Alert");