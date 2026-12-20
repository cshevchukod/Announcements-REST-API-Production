import "dotenv/config";
import type { Request, Response } from "express";
import type { Prisma } from "../../generated/prisma/client.ts";
import createHttpError from "http-errors";
import { v2 as cloudinary } from "cloudinary";
import prisma from "../../prisma/client.ts";

import type {
  GetAnnouncementsQuery,
  AnnouncementParams,
  CreateAnnouncementBody,
  UpdateAnnouncementBody,
} from "../validators/announcements.validator.ts";

import logger from "../logger.ts";
import { removeTemporaryFile } from "../middleware/upload.ts";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const announcementSelect = {
  id: true,
  title: true,
  description: true,
  price: true,
  category: true,
  imageUrl: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
    },
  },
} as const;

const uploadPhoto = async (req: Pick<Request, "file">) => {
  if (!req.file) return null;

  try {
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "announcements",
    });

    logger.info({ imageUrl: result.secure_url }, "Photo uploaded");

    return result.secure_url;
  } finally {
    await removeTemporaryFile(req);
  }
};

export const getAllAnnouncements = async (
  req: Request,
  res: Response<any, { query: GetAnnouncementsQuery }>,
) => {
  const { page, search, sort } = res.locals.query;

  const perPage = 10;
  const skip = (page - 1) * perPage;

  const where: Prisma.AnnouncementWhereInput = {};

  if (search) {
    where.title = {
      contains: search,
      mode: "insensitive",
    };
  }

  const orderBy: Prisma.AnnouncementOrderByWithRelationInput = {
    createdAt: sort === "oldest" ? "asc" : "desc",
  };

  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      skip,
      take: perPage,
      orderBy,
      select: announcementSelect,
    }),
    prisma.announcement.count({ where }),
  ]);

  res.status(200).json({
    data: announcements,
    pagination: {
      total,
      page,
      totalPages: Math.ceil(total / perPage),
      perPage,
    },
  });
};

export const getAnnouncementById = async (
  req: Request<AnnouncementParams>,
  res: Response,
) => {
  const id = Number(req.params.id);

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    select: announcementSelect,
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  res.status(200).json(announcement);
};

export const createAnnouncement = async (
  req: Request<{}, {}, CreateAnnouncementBody>,
  res: Response,
) => {
  const { title, description, price, category } = req.body;
  const userId = Number(req.user!.sub);

  const imageUrl = await uploadPhoto(req);

  const announcement = await prisma.announcement.create({
    data: {
      title,
      description,
      price,
      category,
      userId,
      imageUrl,
    },
    select: announcementSelect,
  });

  logger.info(
    { announcementId: announcement.id, userId },
    "Announcement created",
  );

  res.status(201).json(announcement);
};

export const updateAnnouncement = async (
  req: Request<AnnouncementParams, {}, UpdateAnnouncementBody>,
  res: Response,
) => {
  const id = Number(req.params.id);

  if (!req.file && Object.keys(req.body).length === 0) {
    return res.status(422).json({
      error: "Validation failed",
      details: ["At least one field must be provided"],
    });
  }

  const announcement = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== Number(req.user!.sub)) {
    throw createHttpError(403, "Access denied");
  }

  const data: Prisma.AnnouncementUpdateInput = {
    ...req.body,
  };

  if (req.file) {
    data.imageUrl = await uploadPhoto(req);
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data,
    select: announcementSelect,
  });

  res.status(200).json(updated);
};

export const deleteAnnouncement = async (
  req: Request<AnnouncementParams>,
  res: Response,
) => {
  const id = Number(req.params.id);

  const announcement = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== Number(req.user!.sub)) {
    throw createHttpError(403, "Access denied");
  }

  await prisma.announcement.delete({
    where: { id },
  });

  res.status(204).end();
};
