# Free GPU feasibility for Katya 3D Studio

Research date: 2026-12-22

## Executive result

There is no verified always-free, always-on GPU service suitable for hosting Hunyuan3D 2.1 as Katya's production backend.

The most realistic zero-cost path is a **manual proof of concept** in a free notebook environment, testing Shape generation only first. This is an experiment, not a reliable public API.

## Candidate environments

### Kaggle Notebooks — first experiment candidate

Official documentation describes free access to a single NVIDIA Tesla P100 GPU, subject to availability and queueing. Kaggle's GPU-usage guide currently describes a weekly GPU quota of up to 30 hours (which can vary with demand/resources).

Why test it:
- A P100 may provide enough VRAM for the documented Shape-stage baseline, subject to actual model memory use and setup.
- The weekly quota is more practical for a controlled experiment than a tiny daily demo quota.
- A notebook is suitable for manually running one sample and measuring actual memory/time.

Risks:
- GPU availability is not guaranteed; queueing may occur.
- The official docs do not promise that every account receives the same GPU or quota.
- The Paint stage's documented 21 GB VRAM requirement exceeds the common 16 GB P100 configuration, so do not plan to run Shape + Paint together on that GPU.
- Notebook sessions are not a stable production API and should not be exposed as one.

Official docs:
- https://www.kaggle.com/docs/notebooks
- https://www.kaggle.com/docs/efficient-gpu-usage

### Google Colab free — fallback experiment candidate

Google confirms free GPU/TPU access, but explicitly says availability and usage limits are dynamic, not guaranteed, and may fluctuate. The free tier can run for at most 12 hours depending on availability and usage patterns. Google does not publish a fixed free-tier GPU allocation guarantee.

Why test it:
- Easy browser-based notebook workflow.
- Could be used to check whether a suitable GPU is assigned and run a small Shape-stage experiment.

Risks:
- A GPU is not guaranteed.
- The free tier is heavily restricted for expensive resources.
- Not a persistent production API.
- A T4-class GPU commonly has 16 GB VRAM; verify the actual assigned hardware rather than assuming it.

Official docs:
- https://research.google.com/colaboratory/faq.html

### Hugging Face Spaces ZeroGPU — not the main Hunyuan backend

Official docs state that ZeroGPU can provide large GPU hardware (48 GB VRAM for the default large allocation) and free accounts have a daily quota of 5 minutes. However:
- ZeroGPU is designed for Gradio Spaces.
- Free daily GPU quota is too small to assume a full Hunyuan pipeline can finish.
- Compatibility and model startup time need testing.
- It is more appropriate for a small demo or a hosted Space someone else operates than as Katya's dependable generation service.

Official docs:
- https://huggingface.co/docs/hub/spaces-zerogpu

## Recommended experiment order

1. Use a notebook to inspect the actual GPU model and VRAM; do not download model weights until the assigned GPU is confirmed.
2. Start with Shape only, one small input image, low-cost settings, and a single output.
3. Measure model loading time, peak VRAM, generation time, and output file size.
4. If Shape works, validate the resulting mesh/GLB in the existing Three.js viewer.
5. Do not attempt Paint on a GPU below its documented 21 GB requirement unless a supported low-VRAM mode is explicitly verified.
6. Repeat the same test on the fallback notebook only if the first candidate cannot supply suitable hardware.

## Production decision

Do not build a public Katya endpoint around a free notebook. Notebook runtimes are temporary, quotas vary, and public API exposure would introduce security and reliability problems.

For the eventual production system, use a backend adapter with a queue and a separately hosted GPU worker. Keep the provider replaceable. Until a dependable no-cost worker is confirmed, leave AI generation disabled and keep the Studio's procedural viewer working.

## Scope boundary

This document does not claim that Hunyuan has been installed, that a notebook has been allocated, or that any model generation has succeeded. It records an evidence-based test plan only.
