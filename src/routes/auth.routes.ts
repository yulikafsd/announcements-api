import { Router } from "express";
import { authenticate } from "../middleware/authenticate.ts";
import { validateBody } from "../middleware/validate.ts";
import {
    RegisterSchema,
    LoginSchema,
    RefreshSchema,
} from "../validators/auth.validator.ts";
import * as authController from "../controllers/auth.controller.ts";

const router = Router();

// Public routes
router.post("/register", validateBody(RegisterSchema), authController.register);
router.post("/login", validateBody(LoginSchema), authController.login);
router.post("/refresh", validateBody(RefreshSchema), authController.refresh);

// Protected with accessToken in Authorization routes
router.post("/logout", authenticate, authController.logout);
router.get("/me", authenticate, authController.getMe);

export default router;
