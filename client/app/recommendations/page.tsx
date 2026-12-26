
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "../auth-guard";
import { apiRequest } from "@/lib/api";

type RiskLevel = "HIGH" | "MEDIUM" | "LOW";

type Recommendation = {
  title: string;
  reason: string;
  action: string;
  priority: RiskLevel;
};

type RecommendationResponse = {
  riskLevel: RiskLevel | null;
  recommendations: Recommendation[];
  recommendationSource: "llm" | "rules";
  generatedAt: string;
};

function priorityStyle(priority: RiskLevel) {
  if (priority === "HIGH") {
    return "bg-red-50 text-red-600";
  }

  if (priority === "MEDIUM") {
    return "bg-amber-50 text-amber-600";
  }

  return "bg-green-50 text-green-700";
}

function riskDescription(risk: RiskLevel | null) {
  if (risk === "HIGH") {
    return "Your latest prediction indicates high academic risk. Review these recommendations and consider discussing your progress with an academic advisor.";
  }

  if (risk === "MEDIUM") {
    return "Your latest prediction indicates moderate academic risk. Focus on the suggested improvements to strengthen your academic performance.";
  }

  if (risk === "LOW") {
    return "Your latest prediction indicates low academic risk. Continue monitoring your academic progress and maintain consistent study habits.";
  }

  return "Generate an academic prediction to establish your current risk level.";
}

function RecommendationsContent() {
  const [data, setData] =
    useState<RecommendationResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRecommendations = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response =
        await apiRequest<RecommendationResponse>(
          "/api/student/recommendations"
        );

      setData(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load recommendations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecommendations();
  }, [loadRecommendations]);

  const recommendations = data?.recommendations ?? [];

  const highPriority = recommendations.filter(
    (item) => item.priority === "HIGH"
  ).length;

  const mediumPriority = recommendations.filter(
    (item) => item.priority === "MEDIUM"
  ).length;

  const lowPriority = recommendations.filter(
    (item) => item.priority === "LOW"
  ).length;

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <main className="mx-auto max-w-7xl p-6 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-[#9298aa]">
              Workspace / AI Recommendations
            </p>

            <h1 className="text-3xl font-bold tracking-tight">
              AI Recommendations
            </h1>

            <p className="mt-2 text-sm text-[#9298aa]">
              Personalized guidance to improve your academic performance.
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              href="/"
              className="rounded-xl border border-[#e7e9f1] bg-white px-4 py-3 text-sm font-semibold text-[#555b70] hover:bg-gray-50"
            >
              Back to Dashboard
            </Link>

            <button
              onClick={() => void loadRecommendations()}
              disabled={loading}
              className="rounded-xl bg-[#6558e8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5548d0] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#eceef4] bg-white p-16 text-center">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[#eceafc] border-t-[#6558e8]" />
            <h2 className="font-semibold">
              Generating your recommendations
            </h2>
            <p className="mt-2 text-sm text-[#9298aa]">
              Analyzing your academic performance...
            </p>
          </div>
        ) : data ? (
          <>
            <section className="mb-7 rounded-2xl border border-[#eceef4] bg-white p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-[#9298aa]">
                    Current Academic Risk
                  </p>

                  <div className="mt-3 flex items-center gap-3">
                    <span
                      className={`rounded-xl px-4 py-2 text-sm font-bold ${
                        data.riskLevel
                          ? priorityStyle(data.riskLevel)
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {data.riskLevel ?? "NOT AVAILABLE"}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-sm text-[#9298aa]">
                    Total Recommendations
                  </p>
                  <p className="mt-2 text-3xl font-bold">
                    {recommendations.length}
                  </p>
                </div>
              </div>

              <p className="mt-6 max-w-3xl text-sm leading-7 text-[#656b7e]">
                {riskDescription(data.riskLevel)}
              </p>
            </section>

            <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#eceef4] bg-white p-5">
                <p className="text-sm text-[#9298aa]">
                  High Priority
                </p>
                <p className="mt-3 text-3xl font-bold text-red-600">
                  {highPriority}
                </p>
              </div>

              <div className="rounded-2xl border border-[#eceef4] bg-white p-5">
                <p className="text-sm text-[#9298aa]">
                  Medium Priority
                </p>
                <p className="mt-3 text-3xl font-bold text-amber-600">
                  {mediumPriority}
                </p>
              </div>

              <div className="rounded-2xl border border-[#eceef4] bg-white p-5">
                <p className="text-sm text-[#9298aa]">
                  Low Priority
                </p>
                <p className="mt-3 text-3xl font-bold text-green-600">
                  {lowPriority}
                </p>
              </div>
            </section>

            <section className="mb-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Recommended Actions
                  </h2>
                  <p className="mt-1 text-sm text-[#9298aa]">
                    Focus on higher-priority improvements first.
                  </p>
                </div>

                <span className="rounded-lg bg-[#f2f0ff] px-3 py-2 text-xs font-semibold text-[#6558e8]">
                  {data.recommendationSource === "llm"
                    ? "AI Generated"
                    : "Rule Based"}
                </span>
              </div>

              {recommendations.length === 0 ? (
                <div className="rounded-2xl border border-[#eceef4] bg-white p-12 text-center">
                  No recommendations available.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {recommendations.map((item, index) => (
                    <article
                      key={`${item.title}-${index}`}
                      className="rounded-2xl border border-[#eceef4] bg-white p-6"
                    >
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2f0ff] text-lg text-[#6558e8]">
                          {index + 1}
                        </div>

                        <span
                          className={`rounded-lg px-3 py-2 text-xs font-bold ${priorityStyle(item.priority)}`}
                        >
                          {item.priority} PRIORITY
                        </span>
                      </div>

                      <h3 className="text-lg font-bold">
                        {item.title}
                      </h3>

                      <div className="mt-5">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#9298aa]">
                          Why this matters
                        </p>

                        <p className="text-sm leading-6 text-[#656b7e]">
                          {item.reason}
                        </p>
                      </div>

                      <div className="mt-5 rounded-xl bg-[#f7f6ff] p-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6558e8]">
                          Recommended action
                        </p>

                        <p className="text-sm leading-6 text-[#45415f]">
                          {item.action}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#eceef4] bg-white p-6">
              <h2 className="font-bold">Recommendation Information</h2>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#9298aa]">
                    Recommendation Source
                  </p>
                  <p className="mt-2 text-sm font-semibold">
                    {data.recommendationSource === "llm"
                      ? "Gemini AI"
                      : "Deterministic Recommendation Engine"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#9298aa]">
                    Generated At
                  </p>
                  <p className="mt-2 text-sm font-semibold">
                    {new Date(data.generatedAt).toLocaleString(
                      "en-IN"
                    )}
                  </p>
                </div>
              </div>

              <p className="mt-5 border-t border-[#eceef4] pt-4 text-xs leading-5 text-[#9298aa]">
                Recommendations are generated from recorded academic
                information and model risk classification. They are
                intended as supportive guidance, not a definitive
                assessment of academic ability.
              </p>
            </section>
          </>
        ) : null}

        <p className="mt-6 text-center text-xs text-[#a0a5b5]">
          EduSense · Student Academic Performance
        </p>
      </main>
    </div>
  );
}

export default function RecommendationsPage() {
  return (
    <AuthGuard>
      <RecommendationsContent />
    </AuthGuard>
  );
}
