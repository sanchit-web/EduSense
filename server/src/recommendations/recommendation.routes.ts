import { Router } from "express";
import { requireAuth } from "../auth/auth.middleware.js";
import { getRecommendations } from "./recommendation.controller.js";

const router = Router();

router.get("/", requireAuth, getRecommendations);

export default router;