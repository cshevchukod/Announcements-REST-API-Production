import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import createHttpError from "http-errors";
import { randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import prisma from "../../prisma/client.ts";
import type {
  RegisterBody,
  LoginBody,
  RefreshBody,
} from "../validators/auth.validator.ts";

import logger from "../logger.ts";

const createTokens = async (userId: number) => {
  const accessToken = jwt.sign(
    { sub: String(userId), type: "access" },
    process.env.JWT_SECRET!,
    { expiresIn: "15m" },
  );

  const refreshToken = jwt.sign(
    { sub: String(userId), type: "refresh" },
    process.env.JWT_SECRET!,
    {
      expiresIn: "7d",
      jwtid: randomBytes(16).toString("hex"),
    },
  );

  await prisma.refreshToken.create({
    data: {
      userId,
      token: refreshToken,
    },
  });

  return { accessToken, refreshToken };
};

export const register = async (
  req: Request<{}, {}, RegisterBody>,
  res: Response,
) => {
  const { username, email, password, name } = req.body;

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingUser) {
    throw createHttpError(409, "Username or email already taken");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      name,
    },
  });

  const tokens = await createTokens(user.id);

  logger.info({ userId: user.id }, "User registered");

  res.status(201).json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
};

export const login = async (req: Request<{}, {}, LoginBody>, res: Response) => {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    throw createHttpError(401, "Invalid credentials");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw createHttpError(401, "Invalid credentials");
  }

  await prisma.refreshToken.deleteMany({
    where: { userId: user.id },
  });

  const tokens = await createTokens(user.id);

  logger.info({ userId: user.id }, "User logged in");

  res.status(200).json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
};

export const refresh = async (
  req: Request<{}, {}, RefreshBody>,
  res: Response,
) => {
  const { refreshToken } = req.body;

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET!);

    if (typeof decoded === "string" || decoded.type !== "refresh") {
      throw createHttpError(401, "Invalid refresh token");
    }
  } catch (error) {
    throw createHttpError(401, "Invalid refresh token");
  }

  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
  });

  if (!storedToken) {
    throw createHttpError(401, "Invalid refresh token");
  }

  const deleted = await prisma.refreshToken.deleteMany({
    where: { id: storedToken.id },
  });

  if (deleted.count === 0) {
    throw createHttpError(401, "Invalid refresh token");
  }

  const tokens = await createTokens(storedToken.userId);

  res.status(200).json({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
};

export const logout = async (req: Request, res: Response) => {
  const userId = Number(req.user!.sub);

  await prisma.refreshToken.deleteMany({
    where: { userId },
  });

  res.status(204).end();
};

export const me = async (req: Request, res: Response) => {
  const userId = Number(req.user!.sub);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw createHttpError(404, "User not found");
  }

  res.status(200).json(user);
};
