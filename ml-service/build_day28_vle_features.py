import pandas as pd
from pathlib import Path

DATA = Path("datasets/raw/oulad")
OUTPUT = Path("datasets/processed/day28_vle_features.csv")

KEYS = ["code_module", "code_presentation", "id_student"]

# 1. Load eligible enrollment keys
assessment = pd.read_csv(
    "datasets/processed/day28_assessment_features.csv",
    usecols=KEYS
)

eligible = assessment.drop_duplicates()

assert not eligible.duplicated(KEYS).any()

# 2. Load VLE resource metadata
vle_metadata = pd.read_csv(
    DATA / "vle.csv",
    usecols=[
        "id_site",
        "code_module",
        "code_presentation",
        "activity_type"
    ]
)

assert not vle_metadata.duplicated(
    ["id_site", "code_module", "code_presentation"]
).any()

# 3. Process the large studentVle file in chunks
chunks = []
total_source_rows = 0
total_day28_rows = 0
total_matched_rows = 0

print("Processing studentVle.csv in chunks...")

for chunk in pd.read_csv(
    DATA / "studentVle.csv",
    usecols=KEYS + ["id_site", "date", "sum_click"],
    chunksize=500_000
):
    total_source_rows += len(chunk)

    chunk["date"] = pd.to_numeric(
        chunk["date"], errors="coerce"
    )
    chunk["sum_click"] = pd.to_numeric(
        chunk["sum_click"], errors="coerce"
    )

    # Day 0 through Day 28 inclusive
    chunk = chunk[chunk["date"].between(0, 28)].copy()
    total_day28_rows += len(chunk)

    # Keep only eligible enrollments
    chunk = chunk.merge(
        eligible,
        on=KEYS,
        how="inner",
        validate="many_to_one"
    )

    total_matched_rows += len(chunk)

    if not chunk.empty:
        # Attach activity type using course-specific resource metadata
        chunk = chunk.merge(
            vle_metadata,
            on=[
                "id_site",
                "code_module",
                "code_presentation"
            ],
            how="left",
            validate="many_to_one"
        )

        chunks.append(chunk)

    print(
        f"Processed {total_source_rows:,} source rows | "
        f"Day-28 rows: {total_day28_rows:,} | "
        f"Eligible rows: {total_matched_rows:,}"
    )

# 4. Combine filtered records
if chunks:
    activity = pd.concat(chunks, ignore_index=True)
else:
    raise RuntimeError("No eligible Day-28 VLE activity found.")

# 5. Check metadata quality
missing_activity_type = int(activity["activity_type"].isna().sum())

# 6. Aggregate at enrollment level
features = (
    activity.groupby(KEYS)
    .agg(
        vle_interaction_count=("sum_click", "size"),
        total_clicks=("sum_click", "sum"),
        active_days=("date", "nunique"),
        unique_resources=("id_site", "nunique"),
        activity_types=("activity_type", "nunique")
    )
    .reset_index()
)

features["has_vle"] = 1

# 7. Validate
assert not features.duplicated(KEYS).any()
assert features["total_clicks"].notna().all()
assert features["active_days"].between(1, 29).all()

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
features.to_csv(OUTPUT, index=False)

print("\n========== DAY-28 VLE FEATURE DATASET ==========")
print("Output:", OUTPUT)
print("Source rows processed:", total_source_rows)
print("Day-28 activity records:", total_day28_rows)
print("Eligible activity records:", total_matched_rows)
print("Enrollments with VLE activity:", len(features))
print("Missing activity types:", missing_activity_type)
print("Total clicks:", int(features["total_clicks"].sum()))

print("\nFeature statistics:")
print(
    features[
        [
            "vle_interaction_count",
            "total_clicks",
            "active_days",
            "unique_resources",
            "activity_types"
        ]
    ].describe().round(2).to_string()
)

print("\nPreview:")
print(features.head().to_string(index=False))

print("\nSUCCESS: VLE feature dataset built and validated.")
