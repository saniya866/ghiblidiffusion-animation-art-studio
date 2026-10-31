# GhibliDiffusion

Upload a photograph and a real generative AI image model repaints it as a
hand-painted animated film still — face, pose, clothes and setting preserved,
in rich cinematic colour. Not a filter, not a CSS effect.

Built with TanStack Start (React 19 + TypeScript + Tailwind v4).

## How it works

1. The browser posts your photo to the app's own server route,
   `POST /api/edit-image`.
2. That route builds a carefully written instruction (preserve identity, pose,
   clothing, composition, location; paint as hand-painted cel animation with
   rich natural colour) and sends the photo plus the instruction to a cloud
   image model.
3. The model's stream is forwarded straight back to the browser, so a blurred
   preview appears while the artwork is still being painted, then sharpens.
4. You compare photo vs artwork with a draggable handle, regenerate, or
   download the full-size PNG.

The API key lives only in the server environment. It is never sent to the
browser, never stored in the code, and never logged.

## Environment variables

The app picks its AI backend from the environment:

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` + `OPENAI_IMAGE_MODEL` | Use your own OpenAI account. This is the pair to set on Vercel or any other host. |
| `LOVABLE_API_KEY` | Lovable's built-in AI gateway. Works automatically inside the Lovable preview and on Lovable Publish. |

`OPENAI_IMAGE_MODEL` must be an image model your OpenAI account can access,
exactly as OpenAI names it — currently `gpt-image-2.5-sunburst`.

Copy `.env.example` to `.env` for local work. `.env` is git-ignored.

**Important:** `LOVABLE_API_KEY` is managed by Lovable and is not shown
anywhere, so it cannot be copied into another host's settings. Outside Lovable,
set `OPENAI_API_KEY` + `OPENAI_IMAGE_MODEL` instead — the code path is the same,
only the base URL and key change.

## Privacy

- The photo is sent to the AI model only when you press **Generate artwork**.
- Nothing is written to a database, and there is no gallery of uploads.
- Uploaded files are validated by type (JPG/PNG/WEBP) and size (12 MB max).
- The external AI provider processes the image while generating it.
- Identity and composition preservation is best-effort — results vary, so the
  UI never promises a perfect match.

## Local development

```sh
npm i
npm run dev        # http://localhost:8080
npm test           # unit tests
npm run lint
```

For local runs against your own OpenAI account, put `OPENAI_API_KEY` and
`OPENAI_IMAGE_MODEL` in `.env`.

## Deploy to Vercel (or any other host)

1. **Get the code out of Lovable.** In Lovable: **Project settings → Git →
   connect GitHub**. That creates a private repository and syncs every change
   automatically. (Alternatively, on paid plans: **Project settings → Git →
   Download codebase**, then push the zip's contents to your own repo.)
2. **Create the Vercel project** from that repository — import it, pick the
   synced branch.
3. **Build settings** (Project Settings → Build & Development Settings):
   - Build Command: `npm run build`
   - Node.js version: 22
   - Output Directory: leave empty — the build writes Vercel's own
     `.vercel/output` format and Vercel picks it up.
4. **Environment variables** (Project Settings → Environment Variables): add
   `OPENAI_API_KEY` and `OPENAI_IMAGE_MODEL` (value: `gpt-image-2.5-sunburst`).
5. **Deploy.** Later pushes to the synced branch redeploy automatically.

The build target is chosen automatically: Vercel sets `VERCEL=1` during its own
build, so plain `npm run build` emits `.vercel/output`. Elsewhere, use
`npm run build:vercel` to force the same output, or `NITRO_PRESET=vercel`.
`npm run build` outside Vercel targets Cloudflare, which is what Lovable's
Publish button uses.

You can confirm the Vercel output locally before pushing:

```sh
npm run build:vercel   # writes .vercel/output
```

## Deploy with Lovable instead

Click **Publish** in the Lovable editor. No environment variables to add — the
preview and the published app both use Lovable's built-in AI gateway. If the
`.lovable.app` address is the only thing you dislike, connect your own domain
under **Project settings → Domains** and the app serves from that instead.

## Notes and limits

- Generation takes roughly 20–60 seconds per image and costs credits with
  whichever provider you configured.
- The prompt describes the hand-painted look in original words rather than
  naming a studio or franchise: image models reject prompts that name
  copyrighted studios and characters.
- The strength slider rewrites the actual instruction sent to the model
  (subtle pass / balanced pass / full repaint); it is not a cosmetic control.
