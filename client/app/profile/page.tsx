
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "../auth-guard";
import { apiRequest } from "@/lib/api";

type User = {
  id: string;
  name: string;
  email: string;
};

type StudentProfile = {
  id: string;
  studentId: string;
  department: string | null;
  semester: number | null;
  year: number | null;
  gender: number | null;
  age: number | null;
  learningStyle: number | null;
};

function ProfileContent() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);

  const [studentId, setStudentId] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [learningStyle, setLearningStyle] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const auth = await apiRequest<{ user: User }>("/api/auth/me");
      setUser(auth.user);

      try {
        const response = await apiRequest<{
          studentProfile: StudentProfile;
        }>(`/api/student/profile/${auth.user.id}`);

        const studentProfile = response.studentProfile;

        setProfile(studentProfile);
        setStudentId(studentProfile.studentId);
        setGender(
          studentProfile.gender !== null
            ? String(studentProfile.gender)
            : ""
        );
        setAge(
          studentProfile.age !== null
            ? String(studentProfile.age)
            : ""
        );
        setLearningStyle(
          studentProfile.learningStyle !== null
            ? String(studentProfile.learningStyle)
            : ""
        );
      } catch (err) {
        if (err instanceof Error && err.message.includes("404")) {
          setProfile(null);
          setStudentId("");
          setGender("");
          setAge("");
          setLearningStyle("");
        } else {
          throw err;
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      studentId.trim() === "" ||
      gender === "" ||
      age === "" ||
      learningStyle === ""
    ) {
      setError("Please complete all required profile fields.");
      return;
    }

    const ageValue = Number(age);
    const genderValue = Number(gender);
    const learningStyleValue = Number(learningStyle);

    if (
      !Number.isInteger(ageValue) ||
      ageValue < 18 ||
      ageValue > 29
    ) {
      setError("Age must be between 18 and 29.");
      return;
    }

    if (![0, 1].includes(genderValue)) {
      setError("Please select a valid gender category.");
      return;
    }

    if (![0, 1, 2, 3].includes(learningStyleValue)) {
      setError("Please select a valid learning style category.");
      return;
    }

    setSaving(true);

    try {
      const body = {
        studentId: studentId.trim(),
        gender: genderValue,
        age: ageValue,
        learningStyle: learningStyleValue,
      };

      const response = await apiRequest<{
        message: string;
        studentProfile: StudentProfile;
      }>("/api/student/profile", {
        method: profile ? "PATCH" : "POST",
        body,
      });

      setProfile(response.studentProfile);
      setStudentId(response.studentProfile.studentId);
      setSuccess(
        profile
          ? "Your profile has been updated successfully."
          : "Your student profile has been created successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#e7e9f1] bg-white px-4 py-3 text-sm outline-none focus:border-[#6558e8] focus:ring-2 focus:ring-[#6558e8]/10";

  function DetailCard({
    label,
    value,
  }: {
    label: string;
    value: string | number | null;
  }) {
    return (
      <div className="rounded-xl border border-[#eceef4] bg-[#fafaff] p-5">
        <p className="text-sm text-[#9298aa]">{label}</p>
        <p className="mt-2 font-semibold text-[#25283a]">
          {value ?? "Not available"}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
        <p className="text-sm text-[#9298aa]">
          Loading your profile...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <main className="mx-auto max-w-6xl p-6 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-[#9298aa]">
              Workspace / Student Profile
            </p>
            <h1 className="text-3xl font-bold tracking-tight">
              My Profile
            </h1>
            <p className="mt-2 text-sm text-[#9298aa]">
              Manage your personal and academic information.
            </p>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-[#e7e9f1] bg-white px-4 py-3 text-sm font-semibold text-[#555b70] hover:bg-gray-50"
          >
            Back to Dashboard
          </Link>
        </header>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="mb-7 rounded-2xl border border-[#eceef4] bg-white p-6 md:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f2f0ff] text-2xl font-bold text-[#6558e8]">
              {user?.name?.charAt(0)?.toUpperCase() ?? "S"}
            </div>

            <div>
              <h2 className="text-xl font-bold">
                {user?.name ?? "Student"}
              </h2>
              <p className="mt-1 text-sm text-[#9298aa]">
                {user?.email}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DetailCard
              label="Student ID"
              value={profile?.studentId ?? null}
            />
            <DetailCard
              label="Department"
              value={profile?.department ?? null}
            />
            <DetailCard
              label="Semester"
              value={profile?.semester ?? null}
            />
            <DetailCard
              label="Academic Year"
              value={profile?.year ?? null}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-[#eceef4] bg-white p-6 md:p-8">
          <div className="mb-7">
            <h2 className="text-xl font-bold">
              Learning Profile
            </h2>
            <p className="mt-2 text-sm text-[#9298aa]">
              These details are used by the academic prediction model.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <label className="block text-sm font-medium text-[#555b70]">
                Student ID
                <input
                  type="text"
                  value={studentId}
                  onChange={(event) => setStudentId(event.target.value)}
                  placeholder="Enter your student ID"
                  required
                  className={inputClass}
                />
              </label>

              <label className="block text-sm font-medium text-[#555b70]">
                Gender Category
                <select
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                  required
                  className={inputClass}
                >
                  <option value="">Select category</option>
                  <option value="0">Category 0</option>
                  <option value="1">Category 1</option>
                </select>
              </label>

              <label className="block text-sm font-medium text-[#555b70]">
                Age
                <input
                  type="number"
                  min="18"
                  max="29"
                  step="1"
                  value={age}
                  onChange={(event) => setAge(event.target.value)}
                  placeholder="Enter your age"
                  required
                  className={inputClass}
                />
              </label>

              <label className="block text-sm font-medium text-[#555b70] sm:col-span-2">
                Learning Style
                <select
                  value={learningStyle}
                  onChange={(event) =>
                    setLearningStyle(event.target.value)
                  }
                  required
                  className={inputClass}
                >
                  <option value="">Select category</option>
                  <option value="0">Category 0</option>
                  <option value="1">Category 1</option>
                  <option value="2">Category 2</option>
                  <option value="3">Category 3</option>
                </select>
              </label>
            </div>

            <p className="mt-5 text-xs text-[#9298aa]">
              Category labels are numeric because the original dataset's
              category meanings have not yet been verified.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#6558e8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5548d0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : profile
                    ? "Update Profile"
                    : "Create Profile"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStudentId(profile?.studentId ?? "");
                  setGender(
                    profile?.gender !== null &&
                      profile?.gender !== undefined
                      ? String(profile.gender)
                      : ""
                  );
                  setAge(
                    profile?.age !== null &&
                      profile?.age !== undefined
                      ? String(profile.age)
                      : ""
                  );
                  setLearningStyle(
                    profile?.learningStyle !== null &&
                      profile?.learningStyle !== undefined
                      ? String(profile.learningStyle)
                      : ""
                  );
                  setError("");
                  setSuccess("");
                }}
                disabled={saving}
                className="rounded-xl border border-[#e7e9f1] bg-white px-6 py-3 text-sm font-semibold text-[#555b70] hover:bg-gray-50"
              >
                Reset Changes
              </button>
            </div>
          </form>
        </section>

        <p className="mt-6 text-center text-xs text-[#a0a5b5]">
          EduSense · Student Academic Performance
        </p>
      </main>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}
