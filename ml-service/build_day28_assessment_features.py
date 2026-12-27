import pandas as pd
from pathlib import Path

DATA = Path("datasets/raw/oulad")
OUTPUT = Path("datasets/processed/day28_assessment_features.csv")

KEYS = ["code_module", "code_presentation", "id_student"]

# 1. Load source data
info = pd.read_csv(DATA / "studentInfo.csv")
registration = pd.read_csv(DATA / "studentRegistration.csv")
assessments = pd.read_csv(DATA / "assessments.csv")
submissions = pd.read_csv(DATA / "studentAssessment.csv")

# 2. Normalize date and score columns
registration["date_unregistration"] = pd.to_numeric(
    registration["date_unregistration"], errors="coerce"
)
assessments["date"] = pd.to_numeric(
    assessments["date"], errors="coerce"
)
submissions["date_submitted"] = pd.to_numeric(
    submissions["date_submitted"], errors="coerce"
)
submissions["score"] = pd.to_numeric(
    submissions["score"], errors="coerce"
)

# 3. Construct eligible enrollment cohort
base = info.merge(
    registration[KEYS + ["date_unregistration"]],
    on=KEYS,
    how="left",
    validate="one_to_one"
)

exclude = (
    (base["final_result"] == "Withdrawn")
    & (
        base["date_unregistration"].isna()
        | (base["date_unregistration"] <= 28)
    )
)

eligible = base.loc[
    ~exclude,
    KEYS + [
        "final_result",
        "num_of_prev_attempts",
        "studied_credits"
    ]
].copy()

assert not eligible.duplicated(KEYS).any()

# 4. Attach assessment schedule and type
merged = submissions.merge(
    assessments[
        ["id_assessment", "code_module", "code_presentation",
         "assessment_type", "date"]
    ],
    on="id_assessment",
    how="left",
    validate="many_to_one"
)

# 5. Keep only eligible enrollments
merged = merged.merge(
    eligible[KEYS],
    on=KEYS,
    how="inner",
    validate="many_to_one"
)

# 6. Apply conservative Day-28 rule
early = merged[
    merged["date_submitted"].between(0, 28)
    & merged["date"].between(0, 28)
].copy()

# 7. Aggregate at enrollment level
features = (
    early.groupby(KEYS)
    .agg(
        assessment_submission_count=("id_assessment", "size"),
        assessment_scored_count=("score", "count"),
        assessment_missing_score_count=(
            "score", lambda x: x.isna().sum()
        ),
        assessment_mean=("score", "mean"),
        assessment_max=("score", "max"),
        tma_submission_count=(
            "assessment_type", lambda x: (x == "TMA").sum()
        ),
        cma_submission_count=(
            "assessment_type", lambda x: (x == "CMA").sum()
        )
    )
    .reset_index()
)

# 8. Join features to the complete eligible cohort
dataset = eligible.merge(
    features,
    on=KEYS,
    how="left",
    validate="one_to_one"
)

# Submission counts are zero for students without submissions.
count_columns = [
    "assessment_submission_count",
    "assessment_scored_count",
    "assessment_missing_score_count",
    "tma_submission_count",
    "cma_submission_count"
]

dataset[count_columns] = dataset[count_columns].fillna(0).astype(int)

# Keep assessment_mean and assessment_max as NaN when no score exists.
dataset["has_assessment"] = (
    dataset["assessment_submission_count"] > 0
).astype(int)

dataset["has_assessment_score"] = (
    dataset["assessment_scored_count"] > 0
).astype(int)

# 9. Validation
assert len(dataset) == len(eligible)
assert not dataset.duplicated(KEYS).any()
assert dataset["assessment_submission_count"].sum() == len(early)
assert dataset["assessment_scored_count"].sum() == early["score"].notna().sum()
assert dataset["assessment_missing_score_count"].sum() == early["score"].isna().sum()

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
dataset.to_csv(OUTPUT, index=False)

print("\n========== DAY-28 ASSESSMENT FEATURE DATASET ==========")
print("Output:", OUTPUT)
print("Rows:", len(dataset))
print("Columns:", len(dataset.columns))
print("Unique enrollment keys:", dataset[KEYS].drop_duplicates().shape[0])
print("Total assessment submissions:", dataset["assessment_submission_count"].sum())
print("Scored submissions:", dataset["assessment_scored_count"].sum())
print("Missing scores:", dataset["assessment_missing_score_count"].sum())
print("Genuine zero scores:", int((early["score"] == 0).sum()))
print("Enrollments with assessments:", int(dataset["has_assessment"].sum()))
print("Enrollments with no assessments:", int((dataset["has_assessment"] == 0).sum()))
print("Enrollments with at least one score:", int(dataset["has_assessment_score"].sum()))

print("\nFeature preview:")
print(dataset.head(5).to_string(index=False))

print("\nMissing values:")
print(dataset.isna().sum().to_string())

print("\nTarget distribution:")
print(dataset["final_result"].value_counts().to_string())

print("\nSUCCESS: assessment feature dataset built and validated.")
