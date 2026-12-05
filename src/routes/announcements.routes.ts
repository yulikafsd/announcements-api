import { Router } from "express";
import { authenticate } from "../middleware/authenticate.ts";
import {
    validateBody,
    validateParams,
    validateQuery,
} from "../middleware/validate.ts";
import {
    AnnouncementIdParamSchema,
    AnnouncementQuerySchema,
    CreateAnnouncementSchema,
    UpdateAnnouncementSchema,
} from "../validators/announcements.validator.ts";
import * as announcementsController from "../controllers/announcements.controller.ts";

const router = Router();

// Public routes

router.get(
    "/",
    validateQuery(AnnouncementQuerySchema),
    announcementsController.getAll,
);

router.get(
    "/:id",
    validateParams(AnnouncementIdParamSchema),
    announcementsController.getById,
);

// Protected routes (require valid accessToken)
router.post(
    "/",
    authenticate,
    validateBody(CreateAnnouncementSchema),
    announcementsController.create,
);

router.patch(
    "/:id",
    authenticate,
    validateParams(AnnouncementIdParamSchema),
    validateBody(UpdateAnnouncementSchema),
    announcementsController.update,
);

router.delete(
    "/:id",
    authenticate,
    validateParams(AnnouncementIdParamSchema),
    announcementsController.remove,
);

export default router;
