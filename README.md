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

The app needs **one** of these two pairs:

| Variable | Purpose |
| --- | --- |
| `LOVABLE_API_KEY` | Use Lovable's AI gateway (automatic inside the Lovable preview). |
| `OPENAI_API_KEY` + `OPENAI_IMAGE_MODEL` | Use your own OpenAI account instead. `OPENAI_IMAGE_MODEL` must be an image model id your account can access. |

Copy `.env.example` to `.env` for local work. `.env` is git-ignored.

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

## Deploy to Vercel

1. **Get the code out of Lovable.** In Lovable: Project settings → Git → connect
   GitHub (this creates a private repo and syncs every change), or download the
   codebase and push it to your own repo.
2. **Create the Vercel project** from that repo.
3. **Build settings** (Project Settings → Build & Development Settings):
   - Framework Preset: `Other`
   - Build Command: `npm run build:vercel`
   - Output Directory: `.vercel/output`
4. **Environment variables** (Project Settings → Environment Variables): add
   `OPENAI_API_KEY` and `OPENAI_IMAGE_MODEL`, or `LOVABLE_API_KEY`.
5. **Deploy.** The first build takes a minute; later pushes redeploy
   automatically.

`npm run build:vercel` sets Nitro's `vercel` preset, which emits the
`.vercel/output` structure Vercel expects. `npm run build` on its own targets
Cloudflare, which is what Lovable's own Publish button uses — so keep the two
commands straight: Vercel needs `build:vercel`.

If you'd rather keep Vercel's default `npm run build` command, set
`NITRO_PRESET=vercel` as an environment variable instead; the build picks it up.

## Deploy with Lovable instead

Click **Publish** in the Lovable editor. No environment variables to add — the
preview and published app both use the Lovable AI gateway.

## Notes and limits

- Generation takes roughly 20–60 seconds per image and costs credits with
  whichever provider you configured.
- The prompt describes the hand-painted look in original words rather than
  naming a studio or franchise: image models reject prompts that name
  copyrighted studios and characters.
- The strength slider rewrites the actual instruction sent to the model
  (subtle pass / balanced pass / full repaint); it is not a cosmetic control.
