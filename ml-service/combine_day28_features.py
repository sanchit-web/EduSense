import pandas as pd
from pathlib import Path

PROCESSED = Path("datasets/processed")
KEYS = ["code_module", "code_presentation", "id_student"]

assessment = pd.read_csv(
    PROCESSED / "day28_assessment_features.csv"
)
vle = pd.read_csv(
    PROCESSED / "day28_vle_features.csv"
)

# Verify source datasets
assert not assessment.duplicated(KEYS).any()
assert not vle.duplicated(KEYS).any()

# Join VLE features onto the complete eligible cohort
dataset = assessment.merge(
    vle,
    on=KEYS,
    how="left",
    validate="one_to_one"
)

# Fill missing VLE activity with zero
vle_columns = [
    "vle_interaction_count",
    "total_clicks",
    "active_days",
    "unique_resources",
    "activity_types",
    "has_vle"
]

dataset[vle_columns] = dataset[vle_columns].fillna(0).astype(int)

# Signal indicators
dataset["has_any_signal"] = (
    (dataset["has_assessment_score"] == 1)
    | (dataset["has_vle"] == 1)
).astype(int)

dataset["has_no_early_signal"] = (
    dataset["has_any_signal"] == 0
).astype(int)

# Validation
assert len(dataset) == 27453
assert not dataset.duplicated(KEYS).any()
assert dataset["has_vle"].sum() == len(vle)
assert dataset["total_clicks"].sum() == vle["total_clicks"].sum()
assert dataset["assessment_submission_count"].sum() == 20402
assert dataset["assessment_missing_score_count"].sum() == 8

OUTPUT = PROCESSED / "oulad_day28_master.csv"
dataset.to_csv(OUTPUT, index=False)

print("\n========== MASTER DAY-28 DATASET ==========")
print("Output:", OUTPUT)
print("Rows:", len(dataset))
print("Columns:", len(dataset.columns))
print("Duplicate enrollment keys:", dataset.duplicated(KEYS).sum())

print("\nSignal coverage:")
print("Assessment submissions:", int(dataset["has_assessment"].sum()))
print("Assessment scores:", int(dataset["has_assessment_score"].sum()))
print("VLE activity:", int(dataset["has_vle"].sum()))
print("Any early signal:", int(dataset["has_any_signal"].sum()))
print("No early signal:", int(dataset["has_no_early_signal"].sum()))

print("\nVLE totals:")
print("Interactions:", int(dataset["vle_interaction_count"].sum()))
print("Clicks:", int(dataset["total_clicks"].sum()))

print("\nMissing values:")
print(dataset.isna().sum().to_string())

print("\nTarget distribution:")
print(dataset["final_result"].value_counts().to_string())

print("\nFeature columns:")
print(dataset.columns.tolist())

print("\nSUCCESS: master Day-28 dataset created and validated.")
