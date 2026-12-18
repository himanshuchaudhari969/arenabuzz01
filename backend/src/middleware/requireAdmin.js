import { verifyToken } from "../services/authService.js";
import { HttpError } from "../utils/http.js";

// Lets a request through only with a valid "Authorization: Bearer <token>" header.
export function requireAdmin(admin) {
  return (req, res, next) => {
    const [scheme, token] = (req.get("authorization") ?? "").split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new HttpError(401, "Please log in");
    }
    req.admin = verifyToken(admin, token);
    next();
  };
}
