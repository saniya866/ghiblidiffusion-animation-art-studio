# GhibliDiffusion

GhibliDiffusion turns an uploaded photograph into a hand-painted animated-film-style image using a hosted image-editing model. It is a real AI image-edit request, not a CSS filter or a locally trained model.

## Features

- Upload JPG, PNG, or WEBP images (12 MB maximum).
- Choose illustration strength: subtle (1–3), balanced (4–7), or full repaint (8–10). The selection changes the instruction sent to the model.
- See streamed image previews while generation is in progress.
- Compare the source and result with a draggable before/after control.
- Regenerate or download the finished PNG.
- No app account, database, or saved upload gallery.

Identity, pose, clothing, and scene preservation are instructions to the model, not guarantees. Results can vary.

## Requirements

- Node.js 22.x.
- npm (or another package manager that can install the dependencies in `package.json`).
- Internet access for package installation and AI requests.
- For image generation outside Lovable: an image API key and a model name supported by that provider. The OpenAI path uses `OPENAI_API_KEY` and `OPENAI_IMAGE_MODEL`.

The app can be installed and built without an AI key, but image generation needs a configured provider. Lovable supplies its own gateway key only inside the Lovable environment; that managed key is not available to copy to GitHub or another host.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite and Tailwind CSS v4
- Server route: `POST /api/edit-image`
- Image generation: OpenAI-compatible image edit API, either through Lovable's AI Gateway or directly through an OpenAI account
- Tests: Vitest

## How generation works

1. The browser checks the selected image type and size.
2. When **Generate artwork** is pressed, the browser sends the image and the generated text instruction to `POST /api/edit-image`.
3. The server selects a provider from its environment variables and forwards the image-edit request. The secret key remains on the server.
4. The response stream is read in the browser to show partial previews and the completed image.
5. The user can compare, regenerate, or download the image.

The instruction asks the model to preserve the same people, pose, clothing, composition, and setting while applying a hand-painted animation look. The slider changes the strength wording in that instruction; it does not train or fine-tune the model.

### Model and dataset notes

- In Lovable, the configured gateway model is `openai/gpt-image-2.5-sunburst`.
- Outside Lovable, the project reads `OPENAI_IMAGE_MODEL` exactly as supplied in the environment. `.env.example` gives `gpt-image-2.5-sunburst` as the example value; use a model identifier enabled for your own provider account.
- This repository does not include or train a dataset. The provider's private training data and detailed internal model architecture are not specified by this project, so they should not be claimed in project documentation.

## Run locally

```bash
npm install
cp .env.example .env
```

For generation outside Lovable, add your own credentials to `.env`:

```dotenv
OPENAI_API_KEY=your-private-key
OPENAI_IMAGE_MODEL=gpt-image-2.5-sunburst
```

Keep the real `.env` file private. It is ignored by Git. Never put a secret in a `VITE_` variable or commit it to GitHub.

Start the app and run checks:

```bash
npm run dev       # http://localhost:8080
npm test          # unit tests
npm run lint      # lint the project
```

## Publish the source to GitHub

### Easiest: connect from Lovable

In Lovable, open **Project settings → Git → Connect GitHub** and follow the prompts. This creates a private repository and keeps it synced with the project. Connecting an existing repository is not the Git-sync flow.

### From a source ZIP

Extract the source ZIP first, then create a GitHub repository and upload the extracted project files (not the ZIP file as a single repository file). Keep `.env` and all real API keys out of the upload. The included `.env.example` is safe because its values are blank.

## Deploy to Vercel

1. Import the GitHub repository into Vercel.
2. Use Node.js 22.x. Set the build command to `npm run build`; leave the output directory empty so Vercel can detect Nitro's `.vercel/output`.
3. In the Vercel project's environment-variable settings, add `OPENAI_API_KEY` and `OPENAI_IMAGE_MODEL` for the environments you deploy.
4. Deploy. Vercel's `VERCEL` environment flag selects the Vercel build preset automatically.

To create the Vercel output locally, run:

```bash
npm run build:vercel
```

The server target remains environment-selectable: `NITRO_PRESET` takes precedence; otherwise `VERCEL` selects Vercel; without either, the default is Cloudflare. Lovable Publish uses its Cloudflare target.

## Privacy and limits

- A photo is sent to the configured AI provider only after the user starts generation.
- The app has no database or upload gallery; it does not save generated results as app records.
- The provider processes the image to produce the result. Provider-side handling is governed by that provider's terms and settings.
- Upload validation accepts JPG, PNG, and WEBP, up to 12 MB.
- Generation can take tens of seconds, and provider usage may have a cost or quota.
- The style prompt uses descriptive art terms rather than a studio or franchise name.

## Main project files

- `src/routes/index.tsx` — studio page and user flow
- `src/routes/api/edit-image.ts` — server endpoint for image edits
- `src/lib/image-gateway.server.ts` — provider selection and request forwarding
- `src/lib/generation.ts` — upload rules, strength tiers, and prompt text
- `src/lib/stream-image.ts` — streamed preview handling in the browser
- `.env.example` — names of supported environment variables, with blank values