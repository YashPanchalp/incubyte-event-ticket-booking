import express from "express";

import {
    register,
    login,
    getMe
} from "../controllers/authController.js";

import {
    registerSchema,
    loginSchema
} from "../validators/authValidator.js";

import validate from "../middleware/validate.js";
import authenticate from "../middleware/authMiddleware.js";

const router = express.Router();

router.post(
    "/register",
    validate(registerSchema),
    register
);

router.post(
    "/login",
    validate(loginSchema),
    login
);

router.get(
    "/me",
    authenticate,
    getMe
);

export default router;