
import type { Response } from "express";
import prisma from "../lib/prisma.js";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { generateRecommendations } from "./recommendation.service.js";

export async function getRecommendations(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: {
        userId: req.user.id,
      },
      select: {
        id: true,
      },
    });

    if (!studentProfile) {
      return res.status(404).json({
        message: "Student profile not found",
      });
    }

    const [academicRecord, latestPrediction] = await Promise.all([
      prisma.academicRecord.findFirst({
        where: {
          studentId: studentProfile.id,
        },
        orderBy: {
          recordedAt: "desc",
        },
        select: {
          attendance: true,
          studyHours: true,
          assignmentCompletion: true,
          assignmentScore: true,
          internalMarks: true,
          participation: true,
        },
      }),

      prisma.prediction.findFirst({
        where: {
          studentId: studentProfile.id,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          riskLevel: true,
          probability: true,
          explanation: true,
          createdAt: true,
        },
      }),
    ]);

    if (!academicRecord) {
      return res.status(404).json({
        message: "Academic record not found",
      });
    }

    const recommendations = generateRecommendations(
  academicRecord,
  latestPrediction?.riskLevel ?? null
);

    return res.json({
      riskLevel: latestPrediction?.riskLevel ?? null,
      recommendations,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to generate recommendations:", error);

    return res.status(500).json({
      message: "Failed to generate recommendations",
    });
  }
}
