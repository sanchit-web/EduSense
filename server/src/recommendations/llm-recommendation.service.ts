
import axios from "axios";
import { z } from "zod";

const RecommendationSchema = z.object({
  recommendations: z.array(
    z.object({
      title: z.string().min(1).max(100),
      reason: z.string().min(1).max(300),
      action: z.string().min(1).max(500),
      priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
    })
  ).min(1).max(5),
});

export type LLMRecommendation = z.infer<
  typeof RecommendationSchema
>["recommendations"][number];

type RecommendationInput = {
  academic: {
    attendance: number;
    studyHours: number;
    assignmentCompletion: number | null;
    assignmentScore: number;
    internalMarks: number;
    participation: number;
  };
  riskLevel: "HIGH" | "MEDIUM" | "LOW" | null;
  explanations?: string[];
};

export async function generateLLMRecommendations(
  input: RecommendationInput
): Promise<LLMRecommendation[]> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      systemInstruction: {
        parts: [{
          text: [
            "You generate practical academic-support recommendations.",
            "Use only the supplied student metrics and explanations.",
            "Never invent student facts or claim certainty about future outcomes.",
            "Give specific, supportive, actionable advice.",
            "Treat risk level as context, not a diagnosis.",
            "Return JSON with a recommendations array.",
            "Each item must contain title, reason, action, priority.",
            "priority must be HIGH, MEDIUM, or LOW.",
            "Return between 1 and 5 recommendations."
          ].join(" "),
        }],
      },
      contents: [{
        role: "user",
        parts: [{
          text: JSON.stringify(input),
        }],
      }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            recommendations: {
              type: "ARRAY",
              minItems: 1,
              maxItems: 5,
              items: {
                type: "OBJECT",
                properties: {
                  title: { type: "STRING" },
                  reason: { type: "STRING" },
                  action: { type: "STRING" },
                  priority: {
                    type: "STRING",
                    enum: ["HIGH", "MEDIUM", "LOW"],
                  },
                },
                required: ["title", "reason", "action", "priority"],
              },
            },
          },
          required: ["recommendations"],
        },
      },
    },
    {
      params: { key: apiKey },
      timeout: 60000,
      headers: { "Content-Type": "application/json" },
    }
  );

  const text = response.data?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? "")
    .join("");

  if (!text) {
    throw new Error("Gemini returned an empty response");
  }

  const parsed: unknown = JSON.parse(text);
  const validated = RecommendationSchema.parse(parsed);

  return validated.recommendations;
}
