
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "../auth-guard";
import { apiRequest } from "@/lib/api";

type FeatureContribution = {
  feature: string;
  value: number;
  contribution: number;
};

type PredictionResult = {
  predicted_grade: number;
  probabilities: Record<string, number>;
  explanation: {
    predicted_class: number;
    feature_contributions: FeatureContribution[];
  };
};

type PredictionHistoryItem = {
  id: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  probability: number | null;
  modelName: string;
  modelVersion: string | null;
  explanation: {
    predicted_class?: number;
    feature_contributions?: FeatureContribution[];
  } | null;
  createdAt: string;
};

type HistoryResponse = {
  predictions: PredictionHistoryItem[];
};

function getGradeLabel(grade: number) {
  const labels: Record<number, string> = {
    0: "Low Performance",
    1: "Moderate Performance",
    2: "High Performance",
    3: "High Risk",
  };

  return labels[grade] ?? `Class ${grade}`;
}

function getRiskLabel(grade: number) {
  if (grade === 3) return "HIGH";
  if (grade === 2) return "MEDIUM";
  return "LOW";
}

function getRiskColor(risk: string) {
  if (risk === "HIGH") return "bg-red-50 text-red-600";
  if (risk === "MEDIUM") return "bg-amber-50 text-amber-600";
  return "bg-green-50 text-green-700";
}

function formatFeatureName(feature: string) {
  return feature
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function PredictionsContent() {
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [history, setHistory] = useState<PredictionHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);

    try {
      const response = await apiRequest<HistoryResponse>(
        "/api/student/predictions"
      );

      setHistory(response.predictions ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load prediction history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function generatePrediction() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await apiRequest<{
        prediction: PredictionResult;
      }>("/api/student/predict", {
        method: "POST",
      });

      setResult(response.prediction);
      await loadHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate prediction."
      );
    } finally {
      setLoading(false);
    }
  }

  const risk = result ? getRiskLabel(result.predicted_grade) : "";
  const contributions =
    result?.explanation?.feature_contributions ?? [];

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <main className="mx-auto max-w-7xl p-6 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-[#9298aa]">
              Workspace / Predictions
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Performance Predictions
            </h1>
            <p className="mt-2 text-sm text-[#9298aa]">
              AI-powered academic performance analysis.
            </p>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-[#e7e9f1] bg-white px-4 py-3 text-sm font-semibold text-[#555b70] hover:bg-gray-50"
          >
            Back to Dashboard
          </Link>
        </header>

        <section className="mb-7 rounded-2xl border border-[#eceef4] bg-white p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <h2 className="text-xl font-bold">
                Generate New Prediction
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#9298aa]">
                Analyze your latest academic record using the EduSense
                Random Forest prediction model.
              </p>
            </div>

            <button
              onClick={generatePrediction}
              disabled={loading}
              className="rounded-xl bg-[#6558e8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5548d0] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Analyzing..." : "Generate Prediction"}
            </button>
          </div>

          {loading && (
            <div className="mt-6 rounded-xl bg-[#f7f6ff] p-5 text-sm text-[#6558e8]">
              Your academic data is being analyzed by the ML model...
            </div>
          )}

          {error && (
            <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}
        </section>

        {result && (
          <>
            <section className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-[#eceef4] bg-white p-6 md:col-span-2">
                <p className="text-sm text-[#9298aa]">
                  Predicted Performance
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-3xl font-bold">
                      {getGradeLabel(result.predicted_grade)}
                    </h2>
                    <p className="mt-2 text-sm text-[#9298aa]">
                      Predicted class: {result.predicted_grade}
                    </p>
                  </div>

                  <span
                    className={`rounded-xl px-4 py-2 text-sm font-bold ${getRiskColor(risk)}`}
                  >
                    {risk} RISK
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#eceef4] bg-white p-6">
                <p className="text-sm text-[#9298aa]">
                  Model Confidence
                </p>
                <p className="mt-4 text-3xl font-bold">
                  {(
                    (result.probabilities[
                      String(result.predicted_grade)
                    ] ?? 0) * 100
                  ).toFixed(1)}
                  %
                </p>
                <p className="mt-2 text-xs text-[#9298aa]">
                  Probability assigned to the predicted class
                </p>
              </div>
            </section>

            <section className="mb-7 rounded-2xl border border-[#eceef4] bg-white p-6 md:p-8">
              <h2 className="text-lg font-bold">
                Class Probability Breakdown
              </h2>
              <p className="mt-1 text-sm text-[#9298aa]">
                Model probabilities for each predicted class.
              </p>

              <div className="mt-6 space-y-5">
                {Object.entries(result.probabilities).map(
                  ([grade, probability]) => (
                    <div key={grade}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="font-medium">
                          {getGradeLabel(Number(grade))}
                        </span>
                        <span className="font-semibold">
                          {(probability * 100).toFixed(1)}%
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-[#f0f1f6]">
                        <div
                          className="h-full rounded-full bg-[#6558e8] transition-all"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(100, probability * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            </section>

            <section className="mb-7 rounded-2xl border border-[#eceef4] bg-white p-6 md:p-8">
              <div className="mb-6">
                <h2 className="text-lg font-bold">
                  Prediction Explanation
                </h2>
                <p className="mt-1 text-sm text-[#9298aa]">
                  SHAP feature contributions for this prediction,
                  ranked by absolute contribution.
                </p>
              </div>

              {contributions.length === 0 ? (
                <p className="text-sm text-[#9298aa]">
                  No feature explanations are available.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left">
                    <thead className="bg-[#fafaff] text-xs text-[#858ba1]">
                      <tr>
                        <th className="px-4 py-4">Feature</th>
                        <th className="px-4 py-4">Input Value</th>
                        <th className="px-4 py-4">Contribution</th>
                        <th className="px-4 py-4">Impact</th>
                      </tr>
                    </thead>

                    <tbody>
                      {contributions.map((item) => (
                        <tr
                          key={item.feature}
                          className="border-t border-[#eceef4] text-sm"
                        >
                          <td className="px-4 py-4 font-medium">
                            {formatFeatureName(item.feature)}
                          </td>
                          <td className="px-4 py-4">{item.value}</td>
                          <td className="px-4 py-4">
                            {item.contribution.toFixed(4)}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={
                                item.contribution >= 0
                                  ? "font-semibold text-green-600"
                                  : "font-semibold text-red-600"
                              }
                            >
                              {item.contribution >= 0
                                ? "Positive"
                                : "Negative"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#eceef4] bg-white">
          <div className="border-b border-[#eceef4] p-6">
            <h2 className="font-bold">Prediction History</h2>
            <p className="mt-1 text-xs text-[#9298aa]">
              Previously generated predictions
            </p>
          </div>

          {historyLoading ? (
            <div className="p-10 text-center text-sm text-[#9298aa]">
              Loading prediction history...
            </div>
          ) : history.length === 0 ? (
            <div className="p-10 text-center">
              <h3 className="font-semibold">No predictions yet</h3>
              <p className="mt-2 text-sm text-[#9298aa]">
                Generate your first prediction to see it here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead className="bg-[#fafaff] text-xs text-[#858ba1]">
                  <tr>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Risk Level</th>
                    <th className="px-6 py-4">Probability</th>
                    <th className="px-6 py-4">Model</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-[#eceef4] text-sm"
                    >
                      <td className="px-6 py-5">
                        {new Date(item.createdAt).toLocaleDateString(
                          "en-IN",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-lg px-3 py-2 text-xs font-bold ${getRiskColor(item.riskLevel)}`}
                        >
                          {item.riskLevel}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        {item.probability !== null
                          ? `${(item.probability * 100).toFixed(1)}%`
                          : "--"}
                      </td>

                      <td className="px-6 py-5">
                        {item.modelName}
                        {item.modelVersion
                          ? ` v${item.modelVersion}`
                          : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-xs text-[#a0a5b5]">
          EduSense · Student Academic Performance
        </p>
      </main>
    </div>
  );
}

export default function PredictionsPage() {
  return (
    <AuthGuard>
      <PredictionsContent />
    </AuthGuard>
  );
}
