
import json
from pathlib import Path

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


# --------------------------------------------------
# 1. CONFIGURATION
# --------------------------------------------------

DATA_PATH = Path("datasets/processed/oulad_day28_master.csv")
OUTPUT_DIR = Path("models/oulad_day28")

RANDOM_STATE = 42
N_SPLITS = 5

TARGET = "final_result"
GROUP = "id_student"

CATEGORICAL_FEATURES = [
    "code_module",
    "code_presentation",
]

NUMERICAL_FEATURES = [
    "num_of_prev_attempts",
    "studied_credits",
    "assessment_submission_count",
    "assessment_scored_count",
    "assessment_missing_score_count",
    "assessment_mean",
    "assessment_max",
    "tma_submission_count",
    "cma_submission_count",
    "has_assessment",
    "has_assessment_score",
    "vle_interaction_count",
    "total_clicks",
    "active_days",
    "unique_resources",
    "activity_types",
    "has_vle",
    "has_any_signal",
    "has_no_early_signal",
]

FEATURES = CATEGORICAL_FEATURES + NUMERICAL_FEATURES

CLASS_LABELS = [
    "Distinction",
    "Fail",
    "Pass",
    "Withdrawn",
]


# --------------------------------------------------
# 2. LOAD AND VALIDATE DATA
# --------------------------------------------------

def load_data():
    print("\nLoading OULAD Day-28 dataset...")

    df = pd.read_csv(DATA_PATH)

    required_columns = FEATURES + [TARGET, GROUP]
    missing_columns = set(required_columns) - set(df.columns)

    if missing_columns:
        raise ValueError(f"Missing columns: {sorted(missing_columns)}")

    if df[required_columns].isnull().any()[[TARGET, GROUP]].any():
        raise ValueError("Target or student ID contains missing values.")

    if df[TARGET].nunique() != len(CLASS_LABELS):
        raise ValueError("Unexpected number of target classes.")

    if not set(df[TARGET].unique()).issubset(CLASS_LABELS):
        raise ValueError("Unexpected target labels.")

    print("Dataset shape:", df.shape)
    print("Unique students:", df[GROUP].nunique())
    print("Target distribution:")
    print(df[TARGET].value_counts())

    return df


# --------------------------------------------------
# 3. CREATE PREPROCESSING PIPELINES
# --------------------------------------------------

def create_preprocessor(scale_numeric):
    numeric_steps = [
        ("imputer", SimpleImputer(strategy="median")),
    ]

    if scale_numeric:
        numeric_steps.append(
            ("scaler", StandardScaler())
        )

    numeric_pipeline = Pipeline(numeric_steps)

    categorical_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(handle_unknown="ignore")),
    ])

    preprocessor = ColumnTransformer([
        ("numeric", numeric_pipeline, NUMERICAL_FEATURES),
        ("categorical", categorical_pipeline, CATEGORICAL_FEATURES),
    ])

    return preprocessor


# --------------------------------------------------
# 4. CREATE MODELS
# --------------------------------------------------

def create_models():
    logistic_regression = Pipeline([
        ("preprocessor", create_preprocessor(scale_numeric=True)),
        ("model", LogisticRegression(
            max_iter=3000,
            random_state=RANDOM_STATE,
        )),
    ])

    random_forest = Pipeline([
        ("preprocessor", create_preprocessor(scale_numeric=False)),
        ("model", RandomForestClassifier(
            n_estimators=300,
            min_samples_leaf=2,
            random_state=RANDOM_STATE,
            n_jobs=-1,
        )),
    ])

    return {
        "logistic_regression": logistic_regression,
        "random_forest": random_forest,
    }


# --------------------------------------------------
# 5. STUDENT-GROUPED TRAIN / TEST SPLIT
# --------------------------------------------------

def create_split(df):
    X = df[FEATURES]
    y = df[TARGET]
    groups = df[GROUP]

    splitter = StratifiedGroupKFold(
        n_splits=N_SPLITS,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    train_idx, test_idx = next(
        splitter.split(X, y, groups)
    )

    X_train = X.iloc[train_idx]
    X_test = X.iloc[test_idx]

    y_train = y.iloc[train_idx]
    y_test = y.iloc[test_idx]

    train_students = set(groups.iloc[train_idx])
    test_students = set(groups.iloc[test_idx])

    overlap = train_students & test_students

    if overlap:
        raise ValueError(
            f"Student leakage detected: {len(overlap)} overlapping IDs"
        )

    print("\nTrain records:", len(X_train))
    print("Test records:", len(X_test))
    print("Student overlap:", len(overlap))

    print("\nTraining class distribution:")
    print(y_train.value_counts(normalize=True).mul(100).round(2))

    print("\nTesting class distribution:")
    print(y_test.value_counts(normalize=True).mul(100).round(2))

    return X_train, X_test, y_train, y_test


# --------------------------------------------------
# 6. TRAIN AND EVALUATE MODELS
# --------------------------------------------------

def train_and_evaluate(models, X_train, X_test, y_train, y_test):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    all_results = {}

    for name, model in models.items():
        print("\n" + "=" * 65)
        print("TRAINING:", name.upper())
        print("=" * 65)

        model.fit(X_train, y_train)

        predictions = model.predict(X_test)

        accuracy = accuracy_score(y_test, predictions)
        macro_f1 = f1_score(
            y_test,
            predictions,
            labels=CLASS_LABELS,
            average="macro",
            zero_division=0,
        )
        balanced_accuracy = balanced_accuracy_score(
            y_test,
            predictions,
        )

        print(f"\nAccuracy: {accuracy:.4f}")
        print(f"Macro F1: {macro_f1:.4f}")
        print(f"Balanced accuracy: {balanced_accuracy:.4f}")

        print("\nClassification report:")
        print(classification_report(
            y_test,
            predictions,
            labels=CLASS_LABELS,
            zero_division=0,
        ))

        matrix = confusion_matrix(
            y_test,
            predictions,
            labels=CLASS_LABELS,
        )

        print("Confusion matrix:")
        print("Label order:", CLASS_LABELS)
        print(matrix)

        model_path = OUTPUT_DIR / f"{name}.joblib"
        joblib.dump(model, model_path)

        print("\nSaved model:", model_path)

        all_results[name] = {
            "accuracy": float(accuracy),
            "macro_f1": float(macro_f1),
            "balanced_accuracy": float(balanced_accuracy),
            "confusion_matrix": matrix.tolist(),
            "classification_report": classification_report(
                y_test,
                predictions,
                labels=CLASS_LABELS,
                output_dict=True,
                zero_division=0,
            ),
        }

    return all_results


# --------------------------------------------------
# 7. SAVE EVALUATION RESULTS
# --------------------------------------------------

def save_results(results):
    results_path = OUTPUT_DIR / "evaluation_results.json"

    with open(results_path, "w", encoding="utf-8") as file:
        json.dump(results, file, indent=4)

    print("\nEvaluation results saved:", results_path)


# --------------------------------------------------
# 8. MAIN
# --------------------------------------------------

def main():
    df = load_data()

    X_train, X_test, y_train, y_test = create_split(df)

    models = create_models()

    results = train_and_evaluate(
        models,
        X_train,
        X_test,
        y_train,
        y_test,
    )

    save_results(results)

    print("\n" + "=" * 65)
    print("MODEL COMPARISON")
    print("=" * 65)

    for name, metrics in results.items():
        print(
            f"{name:25s} "
            f"Accuracy: {metrics['accuracy']:.4f} | "
            f"Macro F1: {metrics['macro_f1']:.4f}"
        )

    print("\nOULAD MODEL TRAINING COMPLETED.")


if __name__ == "__main__":
    main()
