import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "./prisma/client.ts";

async function main() {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("Seed is only allowed in development mode");
  }

  const existingUser = await prisma.user.findUnique({
    where: { username: "test_user" },
  });

  if (existingUser) {
    console.log("Test user already exists");
    return;
  }

  const password = process.env.TEST_USER_PASSWORD;

  if (!password || password.length < 6) {
    throw new Error("Invalid TEST_USER_PASSWORD");
  }

  await prisma.user.create({
    data: {
      username: "test_user",
      email: "test_user@example.com",
      name: "Test User",
      password: await bcrypt.hash(password, 10),
    },
  });

  console.log("Test user created successfully");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
