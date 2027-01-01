
import json
from pathlib import Path

import pandas as pd

from sklearn.base import clone
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    f1_score,
)
from sklearn.model_selection import StratifiedGroupKFold

from train_oulad_model import (
    DATA_PATH,
    FEATURES,
    GROUP,
    TARGET,
    RANDOM_STATE,
    N_SPLITS,
    CLASS_LABELS,
    create_models,
)


OUTPUT_DIR = Path("models/oulad_day28")
RESULTS_PATH = OUTPUT_DIR / "cross_validation_results.json"


def main():
    print("\nLoading OULAD dataset...")

    df = pd.read_csv(DATA_PATH)

    X = df[FEATURES]
    y = df[TARGET]
    groups = df[GROUP]

    splitter = StratifiedGroupKFold(
        n_splits=N_SPLITS,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    models = create_models()

    results = {
        name: {
            "accuracy": [],
            "macro_f1": [],
            "balanced_accuracy": [],
            "folds": [],
        }
        for name in models
    }

    print("\nStarting 5-fold student-grouped cross-validation.")

    for fold, (train_idx, test_idx) in enumerate(
        splitter.split(X, y, groups),
        start=1,
    ):
        print("\n" + "=" * 65)
        print(f"FOLD {fold}/{N_SPLITS}")
        print("=" * 65)

        X_train = X.iloc[train_idx]
        X_test = X.iloc[test_idx]

        y_train = y.iloc[train_idx]
        y_test = y.iloc[test_idx]

        train_students = set(groups.iloc[train_idx])
        test_students = set(groups.iloc[test_idx])

        overlap = train_students & test_students

        if overlap:
            raise ValueError(
                f"Student leakage detected in fold {fold}: "
                f"{len(overlap)} overlapping students"
            )

        print("Training records:", len(train_idx))
        print("Testing records:", len(test_idx))
        print("Student overlap:", len(overlap))

        for name, original_model in models.items():
            print(f"\nTraining {name}...")

            model = clone(original_model)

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

            results[name]["accuracy"].append(float(accuracy))
            results[name]["macro_f1"].append(float(macro_f1))
            results[name]["balanced_accuracy"].append(
                float(balanced_accuracy)
            )

            results[name]["folds"].append({
                "fold": fold,
                "accuracy": float(accuracy),
                "macro_f1": float(macro_f1),
                "balanced_accuracy": float(balanced_accuracy),
                "classification_report": classification_report(
                    y_test,
                    predictions,
                    labels=CLASS_LABELS,
                    output_dict=True,
                    zero_division=0,
                ),
            })

            print(f"Accuracy: {accuracy:.4f}")
            print(f"Macro F1: {macro_f1:.4f}")
            print(f"Balanced accuracy: {balanced_accuracy:.4f}")

    # Calculate mean and standard deviation
    for name in results:
        for metric in [
            "accuracy",
            "macro_f1",
            "balanced_accuracy",
        ]:
            values = results[name][metric]

            results[name][f"{metric}_mean"] = float(
                pd.Series(values).mean()
            )

            results[name][f"{metric}_std"] = float(
                pd.Series(values).std(ddof=1)
            )

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    with open(RESULTS_PATH, "w", encoding="utf-8") as file:
        json.dump(results, file, indent=4)

    print("\n" + "=" * 65)
    print("CROSS-VALIDATION SUMMARY")
    print("=" * 65)

    for name, metrics in results.items():
        print(f"\n{name.upper()}")

        print(
            f"Accuracy: {metrics['accuracy_mean']:.4f} "
            f"+/- {metrics['accuracy_std']:.4f}"
        )

        print(
            f"Macro F1: {metrics['macro_f1_mean']:.4f} "
            f"+/- {metrics['macro_f1_std']:.4f}"
        )

        print(
            f"Balanced Accuracy: "
            f"{metrics['balanced_accuracy_mean']:.4f} "
            f"+/- {metrics['balanced_accuracy_std']:.4f}"
        )

    print("\nResults saved to:", RESULTS_PATH)
    print("\nCROSS-VALIDATION COMPLETED.")


if __name__ == "__main__":
    main()
