
import test from "node:test";
import assert from "node:assert/strict";
import { generateRecommendations } from "./recommendation.service.js";

const strongAcademicRecord = {
  attendance: 85,
  studyHours: 6,
  assignmentCompletion: 90,
  assignmentScore: 80,
  internalMarks: 82,
  participation: 75,
};

test("HIGH risk with strong academic metrics recommends advisor review", () => {
  const result = generateRecommendations(strongAcademicRecord, "HIGH");

  assert.equal(result.length, 1);
  assert.equal(result[0]?.title, "Review prediction with an academic advisor");
  assert.equal(result[0].priority, "HIGH");
});

test("low attendance triggers an attendance recommendation", () => {
  const result = generateRecommendations(
    { ...strongAcademicRecord, attendance: 60 },
    "LOW"
  );

  assert.ok(result.some((item) => item.title === "Improve attendance"));
});

test("low assignment completion triggers an assignment recommendation", () => {
  const result = generateRecommendations(
    { ...strongAcademicRecord, assignmentCompletion: 50 },
    "LOW"
  );

  assert.ok(result.some((item) => item.title === "Complete more assignments"));
});

test("multiple weaknesses are sorted by priority", () => {
  const result = generateRecommendations(
    {
      ...strongAcademicRecord,
      attendance: 60,
      studyHours: 1,
      participation: 20,
    },
    "LOW"
  );

  const priorities = result.map((item) => item.priority);
  const rank = { HIGH: 0, MEDIUM: 1, LOW: 2 };

  assert.deepEqual(
    priorities,
    [...priorities].sort((a, b) => rank[a] - rank[b])
  );
});

test("strong metrics with LOW risk return the maintenance recommendation", () => {
  const result = generateRecommendations(strongAcademicRecord, "LOW");

  assert.equal(result.length, 1);
  assert.equal(result[0]?.title, "Maintain your academic routine");
  assert.equal(result[0]?.priority, "LOW");
});
