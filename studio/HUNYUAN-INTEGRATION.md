# Hunyuan3D 2.1 integration plan for Katya 3D Studio

Status: research and interface contract only. No Hunyuan weights, credentials, GPU server, or live generation endpoint are configured.

## Verified model pipeline

The official Tencent repository describes two distinct stages:

1. **Shape:** `Hunyuan3D-Shape-v2-1` generates a mesh from an input image. The documented Python example calls `Hunyuan3DDiTFlowMatchingPipeline.from_pretrained(...)` and passes `image=...`.
2. **Paint:** `Hunyuan3D-Paint-v2-1` applies PBR texture generation to the generated mesh, using the source image as guidance.

The official README lists approximately 10 GB VRAM for shape, 21 GB for texture, and 29 GB for both together. These are GPU-memory requirements, not storage estimates.

**Important:** this repository's documented 2.1 flow is image-to-3D. Katya must first obtain or create a suitable 2D concept image from the user's text prompt. Do not label the current Hunyuan stage as direct text-to-3D.

## Proposed request flow

`User prompt -> image/concept stage -> image validation -> Hunyuan Shape -> optional Hunyuan Paint -> GLB validation -> Studio viewer`

The image/concept stage is a separate provider and must be replaceable. Hunyuan must remain an independently replaceable geometry provider.

## Frontend/backend boundary

The browser must never contain model credentials, provider tokens, or private server URLs. The Studio calls only a Katya-controlled backend endpoint. The backend owns:
- provider selection and credentials;
- upload limits and image validation;
- job creation and status polling;
- timeouts, cancellation, rate limits, and abuse protection;
- output validation and temporary file cleanup.

Do not expose a public Hunyuan Gradio/FastAPI instance without authentication, rate limits, upload limits, and restricted CORS. Do not treat an unrestricted demo endpoint as a production integration.

## Suggested API contract (not implemented yet)

### Create job

`POST /api/3d/jobs`

JSON body:
- `image`: uploaded image or a short-lived upload reference (prefer multipart upload or signed upload; avoid huge base64 JSON);
- `texture`: boolean;
- `output_format`: currently `glb`;
- `project_id`: optional project identifier.

Response:
- `job_id`;
- `status`: `queued` or `processing`.

### Read job

`GET /api/3d/jobs/{job_id}`

Response:
- `status`: `queued | processing | succeeded | failed | cancelled`;
- `stage`: `shape | texture | validation | complete`;
- `progress`: optional numeric estimate;
- `result_url`: short-lived URL only when succeeded;
- `error_code` and safe user-facing `message` when failed.

The browser should poll with backoff and stop on terminal states. The server must verify that a job belongs to the current user/project.

## Output validation

Before returning a GLB:
- enforce a maximum file size;
- verify the file is a valid GLB and has a non-empty scene;
- reject unexpected file types and path traversal;
- store it outside the public source tree;
- use short-lived download access;
- record model version and generation settings in the project.

## Free-compute constraint

The model code/weights being available under a community license does not provide free GPU compute. No always-free hosted GPU endpoint is assumed. Before implementation, test whether a currently available free compute environment can run the required stage within its published limits and terms. If not, keep the integration disabled and continue building/test-driving the Studio with procedural geometry.

## Licensing and attribution checklist

Before enabling generation for other users:
- review the exact current Tencent Hunyuan3D 2.1 Community License and Acceptable Use Policy;
- preserve required notices for distributions;
- disclose the actual provider and clarify that Tencent does not sponsor or endorse Katya;
- respect the license's territory and usage restrictions;
- reassess if the product grows beyond the stated monthly-active-user threshold.

## Implementation sequence

1. Keep the current Studio prototype isolated and functional.
2. Add a provider-neutral job client only after a real backend exists.
3. Add a backend adapter for Hunyuan Shape.
4. Add optional Paint as a separate stage.
5. Validate GLB files and load them into the existing Three.js viewer.
6. Test on mobile with small sample assets; do not download model weights to the phone.
7. Connect the Studio to Katya chat only after the full job lifecycle works.

## Current truth

- The current Studio creates a simple procedural demo character.
- It does not call Hunyuan3D.
- It does not generate models from prompts.
- No free GPU runtime or production API has been confirmed.
