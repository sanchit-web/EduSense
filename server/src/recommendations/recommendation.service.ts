
type AcademicData = {
  attendance: number;
  studyHours: number;
  assignmentCompletion: number | null;
  assignmentScore: number;
  internalMarks: number;
  participation: number;
};

type RiskLevel = "HIGH" | "MEDIUM" | "LOW";

type Recommendation = {
  title: string;
  reason: string;
  action: string;
  priority: RiskLevel;
};

export function generateRecommendations(
  academic: AcademicData,
  riskLevel: RiskLevel | null = null
): Recommendation[] {
  const recommendations: Recommendation[] = [];

  if (academic.attendance < 75) {
    recommendations.push({
      title: "Improve attendance",
      reason: `Your recorded attendance is ${academic.attendance}%.`,
      action:
        "Attend upcoming classes consistently and track your attendance each week.",
      priority: "HIGH",
    });
  }

  if (
    academic.assignmentCompletion !== null &&
    academic.assignmentCompletion < 80
  ) {
    recommendations.push({
      title: "Complete more assignments",
      reason: `Your recorded assignment completion is ${academic.assignmentCompletion}%.`,
      action:
        "Break pending assignments into smaller tasks and schedule time to finish them before their deadlines.",
      priority: "HIGH",
    });
  }

  if (academic.studyHours < 2) {
    recommendations.push({
      title: "Build a consistent study routine",
      reason: `Your recorded study hours are ${academic.studyHours}.`,
      action:
        "Set aside a regular daily study block and review your progress at the end of each week.",
      priority: "MEDIUM",
    });
  }

  if (academic.assignmentScore < 60) {
    recommendations.push({
      title: "Strengthen assignment performance",
      reason: `Your recorded assignment score is ${academic.assignmentScore}.`,
      action:
        "Review feedback on previous assignments, identify recurring mistakes, and practise those topics.",
      priority: "HIGH",
    });
  }

  if (academic.internalMarks < 60) {
    recommendations.push({
      title: "Improve internal assessment performance",
      reason: `Your recorded internal marks are ${academic.internalMarks}.`,
      action:
        "Review the topics covered in internal assessments and practise questions similar to those you found difficult.",
      priority: "HIGH",
    });
  }

  if (academic.participation < 50) {
    recommendations.push({
      title: "Increase academic participation",
      reason: `Your recorded participation score is ${academic.participation}.`,
      action:
        "Aim to contribute regularly in class discussions, ask questions when stuck, and participate in learning activities.",
      priority: "MEDIUM",
    });
  }

  if (recommendations.length === 0) {
    const riskContext =
      riskLevel === "HIGH"
        ? "The model reports HIGH risk, but the available academic metrics did not identify a specific weakness using the current rules."
        : riskLevel === "MEDIUM"
          ? "The model reports MEDIUM risk, but the available academic metrics did not identify a specific weakness using the current rules."
          : "The available academic metrics did not trigger any of the current recommendation rules.";

    recommendations.push({
      title:
        riskLevel === "HIGH"
          ? "Review prediction with an academic advisor"
          : "Maintain your academic routine",
      reason: riskContext,
      action:
        riskLevel === "HIGH"
          ? "Review the prediction alongside recent grades, attendance, and other course-level evidence with a teacher or academic advisor. Do not treat the model prediction alone as proof of academic difficulty."
          : "Continue monitoring attendance, assignment completion, study habits, and assessment results.",
      priority: riskLevel === "HIGH" ? "HIGH" : riskLevel === "MEDIUM" ? "MEDIUM" : "LOW",
    });
  }

  const priorityOrder: Record<RiskLevel, number> = {
    HIGH: 0,
    MEDIUM: 1,
    LOW: 2,
  };

  return recommendations.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );
}
