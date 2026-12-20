import multer from "multer";
import fs from "node:fs/promises";
import type { Request, Response, NextFunction } from "express";
import logger from "../logger.ts";

const upload = multer({ dest: "uploads/" });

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
