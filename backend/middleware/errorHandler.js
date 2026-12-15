export function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, req, res, next) {
  const status = error.status || (error.code === 11000 ? 409 : error.name === "ValidationError" || error.name === "CastError" ? 400 : res.statusCode >= 400 ? res.statusCode : 500);
  res.status(status).json({
    message: error.message || "An unexpected server error occurred.",
    ...(error.name === "ValidationError" && { errors: Object.values(error.errors).map((item) => item.message) }),
  });
}
