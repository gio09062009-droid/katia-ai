#!/usr/bin/env python3
"""Read-only GPU preflight for the Katya 3D Studio Hunyuan experiment.

This script does not download models, install packages, or start generation.
Run it in a Kaggle/Colab notebook after selecting a GPU runtime.
"""

from __future__ import annotations

import shutil
import subprocess


def main() -> None:
    print("KATYA 3D STUDIO — GPU PREFLIGHT")
    print("=" * 42)

    if shutil.which("nvidia-smi"):
        result = subprocess.run(
            [
                "nvidia-smi",
                "--query-gpu=name,memory.total,memory.free",
                "--format=csv,noheader",
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode == 0 and result.stdout.strip():
            print("NVIDIA GPU:")
            print(result.stdout.strip())
        else:
            print("nvidia-smi exists, but GPU details could not be read.")
    else:
        print("No nvidia-smi command found. This runtime may not have an NVIDIA GPU.")

    try:
        import torch  # type: ignore

        print(f"PyTorch: {torch.__version__}")
        print(f"CUDA available: {torch.cuda.is_available()}")

        if not torch.cuda.is_available():
            print("RESULT: STOP — no CUDA GPU is available.")
            return

        for index in range(torch.cuda.device_count()):
            props = torch.cuda.get_device_properties(index)
            total_gib = props.total_memory / (1024**3)
            print(f"GPU {index}: {props.name}")
            print(f"Total VRAM: {total_gib:.2f} GiB")

            if total_gib >= 10:
                print(
                    "Shape-stage memory check: candidate only. "
                    "Actual peak memory must be measured during a real test."
                )
            else:
                print(
                    "Shape-stage memory check: below the model README's "
                    "approximately 10 GB baseline."
                )

            if total_gib >= 21:
                print(
                    "Paint-stage memory check: candidate only. "
                    "Actual peak memory must be measured during a real test."
                )
            else:
                print(
                    "Paint-stage memory check: below the model README's "
                    "approximately 21 GB baseline."
                )

    except ImportError:
        print("PyTorch is not installed in this runtime.")
        print("No packages were installed by this script.")


if __name__ == "__main__":
    main()
