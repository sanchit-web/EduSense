
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "./auth-guard";
import { apiRequest } from "@/lib/api";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type StudentProfile = {
  id: string;
  studentId: string;
  department: string;
  semester: number;
  year: number;
  gender?: string;
  age?: number;
  learningStyle?: string;
};

type AcademicRecord = {
  id: string;
  attendance: number;
  assignmentScore: number;
  internalMarks: number;
  studyHours: number;
  participation: number;
  assignmentCompletion: number | null;
  recordedAt: string;
};

type Prediction = {
  id: string;
  riskLevel: "HIGH" | "MEDIUM" | "LOW";
  probability: number | null;
  explanation: unknown;
  createdAt: string;
};

type Recommendation = {
  title: string;
  reason: string;
  action: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
};

type RecommendationResponse = {
  riskLevel: string | null;
  recommendations: Recommendation[];
  recommendationSource: "llm" | "rules";
  generatedAt: string;
};

type DashboardData = {
  user: User | null;
  profile: StudentProfile | null;
  records: AcademicRecord[];
  predictions: Prediction[];
  recommendations: Recommendation[];
  recommendationSource: string | null;
  error: string | null;
};

const initialData: DashboardData = {
  user: null,
  profile: null,
  records: [],
  predictions: [],
  recommendations: [],
  recommendationSource: null,
  error: null,
};

const metricConfig = [
  {
    title: "Attendance",
    icon: "◷",
    color: "#eea43b",
    background: "#fff5e5",
    subtitle: "Target: 75%",
  },
  {
    title: "Assignment Score",
    icon: "▤",
    color: "#6558e8",
    background: "#f0efff",
    subtitle: "Latest recorded score",
  },
  {
    title: "Internal Marks",
    icon: "✎",
    color: "#249e83",
    background: "#e8f8f3",
    subtitle: "Latest recorded marks",
  },
  {
    title: "Study Hours",
    icon: "◷",
    color: "#e47791",
    background: "#fff0f3",
    subtitle: "Daily study hours",
  },
];



function Sidebar() {
  const navigation = [
    ["◫", "Overview", "/", true],
    ["▤", "Academic Records", "/records", false],
    ["◈", "Predictions", "/predictions", false],
    ["✦", "AI Recommendations", "/recommendations", false],
    ["▦", "Profile", "/profile", false],
  ] as const;

  async function handleLogout() {
    try {
      await apiRequest("/api/auth/logout", {
        method: "POST",
      });

      window.location.href = "/login";
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Unable to logout. Please try again."
      );
    }
  }

  return (
    <aside className="sidebar flex flex-col px-4 py-7">
      <div className="mb-12 flex items-center gap-3 px-2">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#6558e8] text-xl font-bold text-white">
          E
        </div>
        <div className="brand-name">
          <h1 className="text-xl font-bold tracking-tight">EduSense</h1>
          <p className="text-xs text-[#9298aa]">Student Intelligence</p>
        </div>
      </div>

      <p className="nav-label mb-3 px-3 text-[10px] font-bold uppercase tracking-[2px] text-[#a0a5b5]">
        Workspace
      </p>

      <nav className="flex flex-col gap-2">
        {navigation.map(([icon, label, href, active]) => (
          <Link
            key={label}
            href={href}
            className={`nav-item ${active ? "nav-active" : ""}`}
          >
            <span className="text-lg">{icon}</span>
            <span className="nav-label">{label}</span>
          </Link>
        ))}
      </nav>

      <button
        onClick={handleLogout}
        className="mt-5 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#e45d65] transition hover:bg-[#fff0f0]"
      >
        <span className="text-lg">↪</span>
        <span className="nav-label">Logout</span>
      </button>

      <div className="sidebar-footer mt-auto rounded-xl bg-[#f7f6ff] p-4">
        <div className="mb-2 text-xl">✦</div>
        <p className="text-sm font-semibold">Keep improving!</p>
        <p className="mt-1 text-xs leading-5 text-[#858ba1]">
          Small improvements today create better results tomorrow.
        </p>
      </div>
    </aside>
  );
}




function MetricCard({
  title,
  value,
  subtitle,
  icon,
  color,
  background,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  color: string;
  background: string;
}) {
  return (
    <div className="metric-card">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm font-medium text-[#858ba1]">{title}</p>
        <div
          className="metric-icon"
          style={{ color, backgroundColor: background }}
        >
          {icon}
        </div>
      </div>
      <h3 className="text-3xl font-bold tracking-tight">{value}</h3>
      <p className="mt-2 text-xs text-[#9298aa]">{subtitle}</p>
    </div>
  );
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getPriorityStyle(priority: string) {
  if (priority === "HIGH") {
    return { color: "#e45d65", backgroundColor: "#fff0f0" };
  }

  if (priority === "MEDIUM") {
    return { color: "#b98228", backgroundColor: "#fff5e5" };
  }

  return { color: "#249e83", backgroundColor: "#e8f8f3" };
}

export default function Home() {
  const [data, setData] = useState<DashboardData>(initialData);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [predictionMessage, setPredictionMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);

    try {
      const auth = await apiRequest<{ user: User }>("/api/auth/me");

      const user = auth.user;

      let profile: StudentProfile | null = null;
      let records: AcademicRecord[] = [];
      let predictions: Prediction[] = [];
      let recommendations: Recommendation[] = [];
      let recommendationSource: string | null = null;

      try {
        const profileResponse = await apiRequest<{
          studentProfile: StudentProfile;
        }>(`/api/student/profile/${user.id}`);

        profile = profileResponse.studentProfile;
      } catch {
        setData({
          ...initialData,
          user,
          error: "Your student profile has not been created yet.",
        });
        setLoading(false);
        return;
      }

      const results = await Promise.allSettled([
        apiRequest<{ records: AcademicRecord[] }>(
          `/api/student/records/${profile.id}`
        ),
        apiRequest<{ predictions: Prediction[] }>(
          "/api/student/predictions"
        ),
        apiRequest<RecommendationResponse>(
          "/api/student/recommendations"
        ),
      ]);

      if (results[0].status === "fulfilled") {
        records = results[0].value.records ?? [];
      }

      if (results[1].status === "fulfilled") {
        predictions = results[1].value.predictions ?? [];
      }

      if (results[2].status === "fulfilled") {
        recommendations = results[2].value.recommendations ?? [];
        recommendationSource =
          results[2].value.recommendationSource;
      }

      setData({
        user,
        profile,
        records,
        predictions,
        recommendations,
        recommendationSource,
        error: null,
      });
    } catch (error) {
      setData({
        ...initialData,
        error:
          error instanceof Error
            ? error.message
            : "Unable to load dashboard data.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleGeneratePrediction() {
    setGenerating(true);
    setPredictionMessage("");

    try {
      await apiRequest<{ prediction: unknown }>(
        "/api/student/predict",
        {
          method: "POST",
        }
      );

      setPredictionMessage("Prediction generated successfully.");
      await loadDashboard();
    } catch (error) {
      setPredictionMessage(
        error instanceof Error
          ? error.message
          : "Unable to generate prediction."
      );
    } finally {
      setGenerating(false);
    }
  }

  const latestRecord = data.records[0] ?? null;
  const latestPrediction = data.predictions[0] ?? null;

  const metrics = metricConfig.map((item, index) => {
    const values = latestRecord
      ? [
          `${latestRecord.attendance}%`,
          `${latestRecord.assignmentScore}%`,
          `${latestRecord.internalMarks}%`,
          `${latestRecord.studyHours}h`,
        ]
      : ["--", "--", "--", "--"];

    return {
      ...item,
      value: values[index],
    };
  });

  const historicalRecords = [...data.records]
    .reverse()
    .slice(-7);

  const riskColor =
    latestPrediction?.riskLevel === "HIGH"
      ? "#e45d65"
      : latestPrediction?.riskLevel === "MEDIUM"
        ? "#b98228"
        : "#249e83";

  const riskBackground =
    latestPrediction?.riskLevel === "HIGH"
      ? "#fff0f0"
      : latestPrediction?.riskLevel === "MEDIUM"
        ? "#fff5e5"
        : "#e8f8f3";

  const probability = latestPrediction?.probability;
  const probabilityPercent =
    probability == null
      ? null
      : Math.round(probability * 100);

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <Sidebar />

        <main className="dashboard-main min-w-0 flex-1 p-8">
          {/* Header */}
          <header className="mb-9 flex items-center justify-between">
            <div>
              <p className="mb-1 text-sm text-[#9298aa]">
                Workspace / Overview
              </p>
              <h2 className="text-2xl font-bold tracking-tight">
                Student Dashboard
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                aria-label="Notifications"
                className="grid h-10 w-10 place-items-center rounded-xl border border-[#eceef4] bg-white"
              >
                ♧
              </button>

              <div className="flex items-center gap-3 rounded-xl border border-[#eceef4] bg-white p-2 pr-4">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-[#eeeaff] font-bold text-[#6558e8]">
                  {data.user?.name?.charAt(0).toUpperCase() ?? "S"}
                </div>

                <div className="hidden sm:block">
                  <p className="text-sm font-semibold">
                    {data.user?.name ?? "Student"}
                  </p>
                  <p className="text-xs text-[#9298aa]">
                    {data.profile
                      ? `Semester ${data.profile.semester}`
                      : "Student"}
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* Welcome */}
          <section className="mb-7 rounded-2xl bg-gradient-to-r from-[#6558e8] to-[#8879f3] p-7 text-white">
            <p className="mb-2 text-sm text-white/75">
              YOUR ACADEMIC OVERVIEW
            </p>
            <h2 className="text-2xl font-bold">
              Welcome back, {data.user?.name?.split(" ")[0] ?? "Student"}! 👋
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/80">
              Track your academic progress, understand your performance,
              and discover ways to improve with EduSense AI.
            </p>
            {data.profile && (
              <p className="mt-3 text-xs text-white/75">
                {data.profile.department} · {data.profile.studentId}
              </p>
            )}
          </section>

          {/* Loading and error states */}
          {loading && (
            <div className="mb-5 rounded-lg border border-[#e8e4ff] bg-[#f4f2ff] px-4 py-3 text-sm text-[#6558e8]">
              Loading your academic data...
            </div>
          )}

          {data.error && (
            <div className="mb-5 rounded-lg border border-[#f5d5d5] bg-[#fff5f5] px-4 py-3 text-sm text-[#c34e4e]">
              {data.error}
            </div>
          )}

          {/* Academic metrics */}
          <section className="mb-8">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Academic Overview</h3>
              <span className="text-xs text-[#9298aa]">
                {latestRecord
                  ? `Latest record · ${formatDate(latestRecord.recordedAt)}`
                  : "No academic record yet"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {metrics.map((metric) => (
                <MetricCard key={metric.title} {...metric} />
              ))}
            </div>
          </section>

          {/* Performance and risk */}
          <section className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="panel p-6 xl:col-span-2">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <h3 className="font-bold">Performance Overview</h3>
                  <p className="mt-1 text-xs text-[#9298aa]">
                    Academic record history
                  </p>
                </div>

                <span className="rounded-lg bg-[#f4f2ff] px-3 py-2 text-xs font-semibold text-[#6558e8]">
                  {historicalRecords.length} records
                </span>
              </div>

              {historicalRecords.length > 0 ? (
                <>
                  <div className="flex h-52 items-end gap-4 border-b border-l border-[#eceef4] px-3 pb-0 pt-3">
                    {historicalRecords.map((record) => {
                      const score = Math.max(
                        0,
                        Math.min(
                          100,
                          (record.assignmentScore +
                            record.internalMarks) /
                            2
                        )
                      );

                      return (
                        <div
                          key={record.id}
                          className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                        >
                          <div
                            className="chart-bar w-full"
                            style={{ height: `${score}%` }}
                            title={`Average score: ${score}%`}
                          />
                          <span className="mb-2 text-[10px] text-[#9298aa]">
                            {new Date(
                              record.recordedAt
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-4 text-right text-[10px] text-[#9298aa]">
                    Average of assignment score and internal marks
                  </p>
                </>
              ) : (
                <div className="flex h-52 items-center justify-center text-center text-sm text-[#9298aa]">
                  Your performance chart will appear after academic records
                  are added.
                </div>
              )}
            </div>

            <div className="panel p-6">
              <h3 className="font-bold">Academic Risk</h3>
              <p className="mt-1 text-xs text-[#9298aa]">
                Latest ML prediction
              </p>

              <div className="my-8 flex flex-col items-center">
                <div
                  className="grid h-32 w-32 place-items-center rounded-full border-[12px]"
                  style={{
                    borderColor: latestPrediction
                      ? riskColor
                      : "#eceef4",
                  }}
                >
                  <div className="text-center">
                    <p className="text-xl font-bold">
                      {latestPrediction?.riskLevel ?? "--"}
                    </p>
                    <p className="text-[10px] text-[#9298aa]">
                      Risk level
                    </p>
                  </div>
                </div>

                <span
                  className="mt-5 rounded-full px-4 py-2 text-xs font-semibold"
                  style={{
                    color: latestPrediction ? riskColor : "#9298aa",
                    backgroundColor: latestPrediction
                      ? riskBackground
                      : "#f3f4f6",
                  }}
                >
                  {latestPrediction
                    ? "Prediction available"
                    : "No prediction yet"}
                </span>
              </div>

              {probabilityPercent !== null && (
                <p className="text-center text-xs text-[#858ba1]">
                  Predicted class probability: {probabilityPercent}%
                </p>
              )}

              {latestPrediction && (
                <p className="mt-3 text-center text-[10px] text-[#9298aa]">
                  Generated {formatDate(latestPrediction.createdAt)}
                </p>
              )}

              <button
                onClick={handleGeneratePrediction}
                disabled={generating || !latestRecord}
                className="mt-5 w-full rounded-xl bg-[#6558e8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5548d0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {generating
                  ? "Generating..."
                  : "Generate Prediction"}
              </button>

              {predictionMessage && (
                <p className="mt-3 text-center text-xs text-[#858ba1]">
                  {predictionMessage}
                </p>
              )}
            </div>
          </section>

          {/* AI recommendations and academic goals */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="panel p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="font-bold">AI Recommendations</h3>
                  <p className="mt-1 text-xs text-[#9298aa]">
                    Personalized academic guidance
                  </p>
                </div>

                <span className="rounded-lg bg-[#f4f2ff] px-3 py-2 text-xs font-semibold text-[#6558e8]">
                  {data.recommendationSource === "llm"
                    ? "Gemini AI"
                    : data.recommendationSource === "rules"
                      ? "Rule-based"
                      : "Not available"}
                </span>
              </div>

              {data.recommendations.length > 0 ? (
                data.recommendations.map((item, index) => (
                  <div
                    key={`${item.title}-${index}`}
                    className="recommendation-item"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#9298aa]">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <h4 className="text-sm font-semibold">
                            {item.title}
                          </h4>
                        </div>

                        <p className="mt-2 pl-7 text-xs leading-5 text-[#858ba1]">
                          {item.reason}
                        </p>

                        <p className="mt-2 pl-7 text-xs leading-5 text-[#6558e8]">
                          Action: {item.action}
                        </p>
                      </div>

                      <span
                        className="shrink-0 rounded-md px-2 py-1 text-[9px] font-bold"
                        style={getPriorityStyle(item.priority)}
                      >
                        {item.priority}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-8 text-center text-sm text-[#9298aa]">
                  {latestRecord
                    ? "No recommendations are available."
                    : "Add an academic record to receive personalized recommendations."}
                </p>
              )}

              {data.recommendations.length > 0 && (
                <p className="mt-3 text-[10px] text-[#9298aa]">
                  Generated from your latest academic data.
                </p>
              )}
            </div>

            <div className="panel p-6">
              <h3 className="font-bold">Your Academic Goals</h3>
              <p className="mt-1 text-xs text-[#9298aa]">
                Current performance against suggested targets
              </p>

              {latestRecord ? (
                [
                  {
                    label: "Attendance",
                    value: latestRecord.attendance,
                    target: 75,
                  },
                  {
                    label: "Assignment Completion",
                    value:
                      latestRecord.assignmentCompletion ??
                      latestRecord.assignmentScore,
                    target: 85,
                  },
                  {
                    label: "Internal Marks",
                    value: latestRecord.internalMarks,
                    target: 75,
                  },
                ].map((goal) => (
                  <div key={goal.label} className="mt-7">
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="font-medium">{goal.label}</span>
                      <span className="text-[#9298aa]">
                        {goal.value}% / {goal.target}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#f0f0f6]">
                      <div
                        className="h-full rounded-full bg-[#6558e8]"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, goal.value)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-8 text-center text-sm text-[#9298aa]">
                  Academic goals will appear when your first record is
                  available.
                </p>
              )}

              <div className="mt-8 rounded-xl bg-[#f7f6ff] p-4">
                <p className="text-sm font-semibold text-[#6558e8]">
                  Keep moving forward ✦
                </p>
                <p className="mt-1 text-xs leading-5 text-[#858ba1]">
                  Consistent effort and small improvements can make a
                  meaningful difference in your academic journey.
                </p>
              </div>
            </div>
          </section>

          <footer className="py-8 text-center text-xs text-[#a0a5b5]">
            © 2026 EduSense · AI-powered Student Performance Platform
          </footer>
        </main>
      </div>
    </AuthGuard>
  );
}
