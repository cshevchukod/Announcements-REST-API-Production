import multer from "multer";
import type { FileFilterCallback } from "multer";
import fs from "node:fs/promises";
import type { Request, Response, NextFunction } from "express";
import createHttpError from "http-errors";
import logger from "../logger.ts";

const fileFilter = function (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback,
) {
  const allowedTypes = ["image/jpeg", "image/png", "image/gif"];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(createHttpError(400, "Only JPEG, PNG and GIF images are allowed"));
  }
};

const upload = multer({
  dest: "uploads/",
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const removeTemporaryFile = async (req: Pick<Request, "file">) => {
  if (!req.file) return;

  try {
    await fs.unlink(req.file.path);
    delete req.file;
  } catch (err) {
    logger.error({ err }, "Failed to delete temporary file");
  }
};

export const cleanupUpload = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  res.once("finish", () => {
    void removeTemporaryFile(req);
  });

  next();
};

export default upload;
