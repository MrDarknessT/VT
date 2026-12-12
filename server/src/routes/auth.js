import { Router } from "express";
import { signup, login, refresh, logout } from "../controllers/auth.js";
import { asyncHandler } from "../middleware/async-handler.js";

const router = Router();
router.post("/register", asyncHandler(signup));
router.post("/signup", asyncHandler(signup));
router.post("/login", asyncHandler(login));
router.post("/refresh", asyncHandler(refresh));
router.post("/logout", asyncHandler(logout));
export default router;
