import { Router } from "express";

import {
  getAllAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from "../controllers/announcements.controller.ts";

import authenticate from "../middleware/authenticate.ts";

import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.ts";

import {
  AnnouncementParamsSchema,
  CreateAnnouncementSchema,
  UpdateAnnouncementSchema,
  GetAnnouncementsQuerySchema,
} from "../validators/announcements.validator.ts";

import upload, { cleanupUpload } from "../middleware/upload.ts";

const router = Router();

router.get(
  "/",
  validateQuery(GetAnnouncementsQuerySchema),
  getAllAnnouncements,
);

router.get(
  "/:id",
  validateParams(AnnouncementParamsSchema),
  getAnnouncementById,
);

router.post(
  "/",
  authenticate,
  upload.single("image"),
  cleanupUpload,
  validateBody(CreateAnnouncementSchema),
  createAnnouncement,
);

router.patch(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),
  upload.single("image"),
  cleanupUpload,
  validateBody(UpdateAnnouncementSchema),
  updateAnnouncement,
);

router.delete(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),
  deleteAnnouncement,
);

export default router;
