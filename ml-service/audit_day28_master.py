import pandas as pd
from pathlib import Path

path = Path("datasets/processed/oulad_day28_master.csv")
df = pd.read_csv(path)

KEYS = ["code_module", "code_presentation", "id_student"]
TARGET = "final_result"

# These are identifiers or target, never model inputs.
FORBIDDEN_FEATURES = [
    "id_student",
    "final_result",
    "date_unregistration",
    "date_submitted",
    "score",
    "ExamScore",
    "date"
]

print("\n========== 1. STRUCTURAL VALIDATION ==========")
print("Shape:", df.shape)
print("Duplicate enrollment keys:", df.duplicated(KEYS).sum())
print("Missing target values:", df[TARGET].isna().sum())
print("Unexpected target labels:",
      sorted(set(df[TARGET].dropna()) -
             {"Distinction", "Pass", "Fail", "Withdrawn"}))

print("\n========== 2. MISSING VALUE AUDIT ==========")
print(df.isna().sum()[df.isna().sum() > 0].to_string())

allowed_missing = {"assessment_mean", "assessment_max"}
unexpected_missing = [
    c for c in df.columns
    if df[c].isna().any() and c not in allowed_missing
]
print("Unexpected missing columns:", unexpected_missing)

print("\n========== 3. FEATURE LOGIC ==========")
checks = {
    "has_assessment matches submission count":
        (df["has_assessment"] ==
         (df["assessment_submission_count"] > 0).astype(int)).all(),

    "has_assessment_score matches scored count":
        (df["has_assessment_score"] ==
         (df["assessment_scored_count"] > 0).astype(int)).all(),

    "has_vle matches interaction count":
        (df["has_vle"] ==
         (df["vle_interaction_count"] > 0).astype(int)).all(),

    "has_any_signal is correct":
        (df["has_any_signal"] ==
         ((df["has_assessment_score"] == 1) |
          (df["has_vle"] == 1)).astype(int)).all(),

    "has_no_early_signal is correct":
        (df["has_no_early_signal"] ==
         (df["has_any_signal"] == 0).astype(int)).all(),

    "assessment counts are consistent":
        (df["assessment_submission_count"] ==
         df["assessment_scored_count"] +
         df["assessment_missing_score_count"]).all(),

    "TMA + CMA counts do not exceed submissions":
        ((df["tma_submission_count"] +
          df["cma_submission_count"]) <=
         df["assessment_submission_count"]).all(),

    "active days within Day 0-28":
        df["active_days"].between(0, 29).all(),

    "clicks are nonnegative":
        (df["total_clicks"] >= 0).all()
}

for name, passed in checks.items():
    print(f"{'PASS' if passed else 'FAIL'}: {name}")

print("\n========== 4. MODEL INPUT LEAKAGE CHECK ==========")
candidate_features = [
    c for c in df.columns
    if c not in KEYS + [TARGET]
]

forbidden_found = [
    c for c in candidate_features
    if c in FORBIDDEN_FEATURES
]

print("Candidate feature columns:", candidate_features)
print("Forbidden columns found among candidates:", forbidden_found)

print("\n========== 5. TARGET DISTRIBUTION ==========")
print(df[TARGET].value_counts().to_string())
print("\nTarget percentages:")
print((df[TARGET].value_counts(normalize=True) * 100).round(2).to_string())

print("\n========== 6. SIGNAL VS OUTCOME ==========")
print(pd.crosstab(
    df["has_any_signal"],
    df[TARGET],
    normalize="index"
).mul(100).round(2).to_string())

print("\n========== 7. NUMERIC FEATURE SUMMARY ==========")
numeric = [
    "num_of_prev_attempts",
    "studied_credits",
    "assessment_submission_count",
    "assessment_mean",
    "assessment_max",
    "total_clicks",
    "active_days",
    "unique_resources",
    "activity_types"
]
print(df[numeric].describe().round(2).to_string())

print("\n========== FINAL AUDIT STATUS ==========")
passed = (
    len(df) == 27453
    and df.duplicated(KEYS).sum() == 0
    and df[TARGET].notna().all()
    and not unexpected_missing
    and not forbidden_found
    and all(checks.values())
)

print("MASTER AUDIT:", "PASS" if passed else "FAIL")
