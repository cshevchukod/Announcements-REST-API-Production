import { Router } from "express";
import { register } from "../controllers/auth.controller.ts";
import { validateBody } from "../middleware/validate.ts";
import { RegisterSchema } from "../validators/auth.validator.ts";

const router = Router();

router.post("/register", validateBody(RegisterSchema), register);

export default router;
