// Wraps an async controller so any thrown error / rejected promise
// automatically goes to next(err) instead of needing try/catch everywhere.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;