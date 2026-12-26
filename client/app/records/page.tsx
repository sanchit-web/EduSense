
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "../auth-guard";
import { apiRequest } from "@/lib/api";

type AcademicRecord = {
  id: string;
  attendance: number;
  assignmentScore: number;
  internalMarks: number;
  studyHours: number;
  participation: number;
  previousGpa: number | null;
  semester: number;
  resources?: number | null;
  extracurricular?: number | null;
  motivation?: number | null;
  internet?: number | null;
  onlineCourses?: number | null;
  discussions?: number | null;
  assignmentCompletion?: number | null;
  edutech?: number | null;
  stressLevel?: number | null;
  recordedAt: string;
};

type RecordsResponse = {
  records: AcademicRecord[];
};

type RecordForm = {
  attendance: string;
  assignmentScore: string;
  internalMarks: string;
  studyHours: string;
  participation: string;
  previousGpa: string;
  semester: string;
  resources: string;
  extracurricular: string;
  motivation: string;
  internet: string;
  onlineCourses: string;
  discussions: string;
  assignmentCompletion: string;
  edutech: string;
  stressLevel: string;
};

const initialForm: RecordForm = {
  attendance: "",
  assignmentScore: "",
  internalMarks: "",
  studyHours: "",
  participation: "",
  previousGpa: "",
  semester: "",
  resources: "",
  extracurricular: "",
  motivation: "",
  internet: "",
  onlineCourses: "",
  discussions: "",
  assignmentCompletion: "",
  edutech: "",
  stressLevel: "",
};

function AcademicRecordsContent() {
  const [records, setRecords] = useState<AcademicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<RecordForm>(initialForm);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const auth = await apiRequest<{
        user: { id: string };
      }>("/api/auth/me");

      const profileResponse = await apiRequest<{
        studentProfile: { id: string };
      }>(`/api/student/profile/${auth.user.id}`);

      const response = await apiRequest<RecordsResponse>(
        `/api/student/records/${profileResponse.studentProfile.id}`
      );

      setRecords(response.records ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load academic records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  function updateField(field: keyof RecordForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const requiredFields: (keyof RecordForm)[] = [
      "attendance",
      "assignmentScore",
      "internalMarks",
      "studyHours",
      "participation",
      "semester",
      "resources",
      "extracurricular",
      "motivation",
      "internet",
      "onlineCourses",
      "discussions",
      "assignmentCompletion",
      "edutech",
      "stressLevel",
    ];

    for (const field of requiredFields) {
      if (form[field].trim() === "") {
        setFormError("Please complete all required fields.");
        return;
      }
    }

    const numericValues = Object.entries(form)
      .filter(([, value]) => value.trim() !== "")
      .map(([, value]) => Number(value));

    if (numericValues.some((value) => !Number.isFinite(value))) {
      setFormError("Please enter valid numeric values.");
      return;
    }

    if (
      Number(form.attendance) < 0 ||
      Number(form.attendance) > 100 ||
      Number(form.assignmentScore) < 0 ||
      Number(form.assignmentScore) > 100 ||
      Number(form.assignmentCompletion) < 0 ||
      Number(form.assignmentCompletion) > 100 ||
      Number(form.studyHours) < 5 ||
      Number(form.studyHours) > 44 ||
      Number(form.resources) < 0 ||
      Number(form.resources) > 2 ||
      Number(form.extracurricular) < 0 ||
      Number(form.extracurricular) > 1 ||
      Number(form.motivation) < 0 ||
      Number(form.motivation) > 2 ||
      Number(form.internet) < 0 ||
      Number(form.internet) > 1 ||
      Number(form.onlineCourses) < 0 ||
      Number(form.onlineCourses) > 20 ||
      Number(form.discussions) < 0 ||
      Number(form.discussions) > 1 ||
      Number(form.edutech) < 0 ||
      Number(form.edutech) > 1 ||
      Number(form.stressLevel) < 0 ||
      Number(form.stressLevel) > 2
    ) {
      setFormError("One or more values are outside the allowed range.");
      return;
    }

    if (
      !Number.isInteger(Number(form.semester)) ||
      Number(form.semester) < 1
    ) {
      setFormError("Semester must be a positive whole number.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        attendance: Number(form.attendance),
        assignmentScore: Number(form.assignmentScore),
        internalMarks: Number(form.internalMarks),
        studyHours: Number(form.studyHours),
        participation: Number(form.participation),
        previousGpa:
          form.previousGpa.trim() === ""
            ? null
            : Number(form.previousGpa),
        semester: Number(form.semester),
        resources: Number(form.resources),
        extracurricular: Number(form.extracurricular),
        motivation: Number(form.motivation),
        internet: Number(form.internet),
        onlineCourses: Number(form.onlineCourses),
        discussions: Number(form.discussions),
        assignmentCompletion: Number(form.assignmentCompletion),
        edutech: Number(form.edutech),
        stressLevel: Number(form.stressLevel),
      };

      await apiRequest<{ message: string; record: AcademicRecord }>(
        "/api/student/records",
        {
          method: "POST",
          body: payload,
        }
      );

      setForm(initialForm);
      setShowForm(false);
      await loadRecords();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save academic record."
      );
    } finally {
      setSaving(false);
    }
  }

  function inputClass() {
    return "mt-2 w-full rounded-xl border border-[#e7e9f1] bg-white px-4 py-3 text-sm outline-none focus:border-[#6558e8] focus:ring-2 focus:ring-[#6558e8]/10";
  }

  function renderInput(
    label: string,
    field: keyof RecordForm,
    options?: {
      min?: number;
      max?: number;
      step?: number;
      optional?: boolean;
      placeholder?: string;
    }
  ) {
    return (
      <label className="block text-sm font-medium text-[#555b70]">
        {label}
        {options?.optional && (
          <span className="ml-1 text-xs text-[#9298aa]">(Optional)</span>
        )}
        <input
          type="number"
          min={options?.min}
          max={options?.max}
          step={options?.step ?? "any"}
          value={form[field]}
          onChange={(event) => updateField(field, event.target.value)}
          placeholder={options?.placeholder ?? "Enter value"}
          required={!options?.optional}
          className={inputClass()}
        />
      </label>
    );
  }

  function renderSelect(
    label: string,
    field: keyof RecordForm,
    values: number[]
  ) {
    return (
      <label className="block text-sm font-medium text-[#555b70]">
        {label}
        <select
          value={form[field]}
          onChange={(event) => updateField(field, event.target.value)}
          required
          className={inputClass()}
        >
          <option value="">Select category</option>
          {values.map((value) => (
            <option key={value} value={value}>
              Category {value}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <main className="mx-auto max-w-7xl p-6 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-[#9298aa]">
              Workspace / Academic Records
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              Academic Records
            </h1>
            <p className="mt-2 text-sm text-[#9298aa]">
              View and track your academic performance history.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-xl border border-[#e7e9f1] bg-white px-4 py-3 text-sm font-semibold text-[#555b70] hover:bg-gray-50"
            >
              Back to Dashboard
            </Link>

            <button
              onClick={() => {
                setShowForm((current) => !current);
                setFormError("");
              }}
              className="rounded-xl bg-[#6558e8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5548d0]"
            >
              {showForm ? "Close Form" : "+ Add Record"}
            </button>

            <button
              onClick={() => void loadRecords()}
              disabled={loading}
              className="rounded-xl border border-[#e7e9f1] bg-white px-4 py-3 text-sm font-semibold text-[#555b70] hover:bg-gray-50 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        {showForm && (
          <section className="mb-7 rounded-2xl border border-[#eceef4] bg-white p-6 md:p-8">
            <div className="mb-7">
              <h2 className="text-xl font-bold">Add Academic Record</h2>
              <p className="mt-2 text-sm text-[#9298aa]">
                Enter your latest academic performance and learning details.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-7">
                <h3 className="mb-4 font-semibold">Academic Performance</h3>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {renderInput("Attendance (%)", "attendance", {
                    min: 0,
                    max: 100,
                  })}
                  {renderInput("Assignment Score", "assignmentScore", {
                    min: 0,
                    max: 100,
                  })}
                  {renderInput("Internal Marks", "internalMarks", {
                    min: 0,
                  })}
                  {renderInput("Study Hours per Week", "studyHours", {
                    min: 5,
                    max: 44,
                  })}
                  {renderInput("Participation", "participation", {
                    min: 0,
                  })}
                  {renderInput("Previous GPA", "previousGpa", {
                    min: 0,
                    optional: true,
                  })}
                  {renderInput("Semester", "semester", {
                    min: 1,
                    step: 1,
                  })}
                  {renderInput(
                    "Assignment Completion (%)",
                    "assignmentCompletion",
                    { min: 0, max: 100 }
                  )}
                </div>
              </div>

              <div className="mb-7 border-t border-[#eceef4] pt-6">
                <h3 className="mb-2 font-semibold">Learning & Study Details</h3>
                <p className="mb-4 text-xs text-[#9298aa]">
                  Select the category values used by the prediction model.
                  Category labels are kept neutral until their meanings are
                  verified.
                </p>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {renderSelect("Resources", "resources", [0, 1, 2])}
                  {renderSelect(
                    "Extracurricular Activities",
                    "extracurricular",
                    [0, 1]
                  )}
                  {renderSelect("Motivation", "motivation", [0, 1, 2])}
                  {renderSelect("Internet Access", "internet", [0, 1])}
                  {renderInput("Online Courses", "onlineCourses", {
                    min: 0,
                    max: 20,
                    step: 1,
                  })}
                  {renderSelect("Discussions", "discussions", [0, 1])}
                  {renderSelect("EduTech", "edutech", [0, 1])}
                  {renderSelect("Stress Level", "stressLevel", [0, 1, 2])}
                </div>
              </div>

              {formError && (
                <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
                  {formError}
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#6558e8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5548d0] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving Record..." : "Save Academic Record"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setForm(initialForm);
                    setFormError("");
                    setShowForm(false);
                  }}
                  disabled={saving}
                  className="rounded-xl border border-[#e7e9f1] px-6 py-3 text-sm font-semibold text-[#555b70] hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#eceef4] bg-white p-6">
            <p className="text-sm text-[#9298aa]">Total Records</p>
            <p className="mt-3 text-3xl font-bold">{records.length}</p>
          </div>

          <div className="rounded-2xl border border-[#eceef4] bg-white p-6">
            <p className="text-sm text-[#9298aa]">Latest Attendance</p>
            <p className="mt-3 text-3xl font-bold">
              {records.length ? `${records[0].attendance}%` : "--"}
            </p>
          </div>

          <div className="rounded-2xl border border-[#eceef4] bg-white p-6">
            <p className="text-sm text-[#9298aa]">Latest Study Hours</p>
            <p className="mt-3 text-3xl font-bold">
              {records.length ? `${records[0].studyHours}h` : "--"}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#eceef4] bg-white">
          <div className="flex items-center justify-between border-b border-[#eceef4] p-6">
            <div>
              <h2 className="font-bold">Academic History</h2>
              <p className="mt-1 text-xs text-[#9298aa]">
                Your records, newest first
              </p>
            </div>
            <span className="rounded-lg bg-[#f2f0ff] px-3 py-2 text-xs font-semibold text-[#6558e8]">
              {records.length} records
            </span>
          </div>

          {error && (
            <div className="m-6 rounded-lg bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center text-sm text-[#9298aa]">
              Loading your academic records...
            </div>
          ) : records.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mb-3 text-3xl">▤</div>
              <h3 className="font-semibold">No academic records yet</h3>
              <p className="mt-2 text-sm text-[#9298aa]">
                Add your first academic record to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-[#fafaff] text-xs text-[#858ba1]">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Attendance</th>
                    <th className="px-6 py-4 font-semibold">Assignment</th>
                    <th className="px-6 py-4 font-semibold">Internal Marks</th>
                    <th className="px-6 py-4 font-semibold">Study Hours</th>
                    <th className="px-6 py-4 font-semibold">Participation</th>
                  </tr>
                </thead>

                <tbody>
                  {records.map((record) => (
                    <tr
                      key={record.id}
                      className="border-t border-[#eceef4] text-sm hover:bg-[#fafaff]"
                    >
                      <td className="px-6 py-5 font-medium">
                        {new Date(record.recordedAt).toLocaleDateString(
                          "en-IN",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </td>
                      <td className="px-6 py-5">{record.attendance}%</td>
                      <td className="px-6 py-5">
                        {record.assignmentScore}%
                      </td>
                      <td className="px-6 py-5">{record.internalMarks}</td>
                      <td className="px-6 py-5">{record.studyHours}h</td>
                      <td className="px-6 py-5">{record.participation}</td>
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

export default function AcademicRecordsPage() {
  return (
    <AuthGuard>
      <AcademicRecordsContent />
    </AuthGuard>
  );
}
