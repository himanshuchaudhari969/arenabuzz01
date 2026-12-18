import { HttpError } from "../utils/http.js";

// Express knows this is an error handler because it takes 4 arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  // Errors from Express itself, such as invalid JSON in a request body.
  if (error.expose && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  return res.status(500).json({ error: "Something went wrong" });
}
