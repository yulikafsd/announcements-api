import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { authenticate } from "../middleware/authenticate.ts";
import { validateBody } from "../middleware/validate.ts";
import {
    RegisterSchema,
    LoginSchema,
    RefreshSchema,
} from "../validators/auth.validator.ts";
import * as authController from "../controllers/auth.controller.ts";

const router = Router();

// Rate limiter: <10 requests in 15 minutes for auth-routes
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later" },
});

router.use(authLimiter);

// Public routes
router.post("/register", validateBody(RegisterSchema), authController.register);
router.post("/login", validateBody(LoginSchema), authController.login);
router.post("/refresh", validateBody(RefreshSchema), authController.refresh);

// Protected routes (require valid accessToken)
router.post("/logout", authenticate, authController.logout);
router.get("/me", authenticate, authController.getMe);

export default router;
