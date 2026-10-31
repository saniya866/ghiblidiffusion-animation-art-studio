import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  Leaf,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { BeforeAfter } from "@/components/studio/BeforeAfter";
import { StrengthControl } from "@/components/studio/StrengthControl";
import { UploadDropzone } from "@/components/studio/UploadDropzone";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { buildPrompt, outputSizeFor, validateImageFile } from "@/lib/generation";
import { streamImage } from "@/lib/stream-image";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GhibliDiffusion — Turn a photo into hand-painted animation art" },
      {
        name: "description",
        content:
          "Upload a photograph and GhibliDiffusion repaints it as a hand-painted animated film still with a real generative AI model. Your face, pose, clothes and setting stay recognisably yours.",
      },
      { property: "og:title", content: "GhibliDiffusion — photo to hand-painted animation art" },
      {
        property: "og:description",
        content:
          "A real AI image model, not a filter: upload a photo, choose how strongly to illustrate it, then compare and download your artwork.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});

type Stage = "idle" | "ready" | "generating" | "done";

export default function StudioPage() {
  const [file, setFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [strength, setStrength] = useState(6);
  const [artwork, setArtwork] = useState<string | null>(null);
  const [isFinal, setIsFinal] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (stage !== "generating") return;
    const started = Date.now();
    setElapsed(0);
    const id = window.setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );

  const handleFile = useCallback((next: File) => {
    const problem = validateImageFile(next);
    if (problem) {
      setError(problem);
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(next);
    objectUrlRef.current = url;
    setFile(next);
    setPhotoUrl(url);
    setDims(null);
    setArtwork(null);
    setIsFinal(false);
    setError(null);
    setStage("ready");

    const probe = new window.Image();
    probe.onload = () => setDims({ width: probe.naturalWidth, height: probe.naturalHeight });
    probe.src = url;
  }, []);

  const generate = useCallback(async () => {
    if (!file) {
      setError("Add a photograph first, then press Generate artwork.");
      return;
    }

    setStage("generating");
    setError(null);
    setArtwork(null);
    setIsFinal(false);

    const form = new FormData();
    form.append("image", file, file.name);
    form.append("prompt", buildPrompt(strength));
    form.append("size", outputSizeFor(dims?.width ?? 0, dims?.height ?? 0));
    form.append("quality", "high");
    form.append("partial_images", "1");

    try {
      await streamImage("/api/edit-image", form, (src, final) => {
        setArtwork(src);
        setIsFinal(final);
      });
      setStage("done");
      toast.success("Your artwork is ready.");
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message
          ? cause.message
          : "Generation failed. Please try once more.",
      );
      setStage("ready");
      toast.error("That generation didn't finish.");
    }
  }, [file, strength, dims]);

  const reset = useCallback(() => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    setFile(null);
    setPhotoUrl(null);
    setDims(null);
    setArtwork(null);
    setIsFinal(false);
    setError(null);
    setStage("idle");
  }, []);

  const download = useCallback(() => {
    if (!artwork) return;
    const link = document.createElement("a");
    link.href = artwork;
    link.download = `ghiblidiffusion-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success("Saved to your downloads.");
  }, [artwork]);

  const busy = stage === "generating";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground">
              <Leaf className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-lg font-semibold tracking-tight">GhibliDiffusion</p>
              <p className="text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
                AI illustration studio
              </p>
            </div>
          </div>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground sm:flex">
            <a className="transition-colors hover:text-foreground" href="#studio">
              Studio
            </a>
            <a className="transition-colors hover:text-foreground" href="#how">
              How it works
            </a>
            <a className="transition-colors hover:text-foreground" href="#privacy">
              Privacy
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-24">
        <section className="mx-auto max-w-3xl pt-14 pb-10 text-center sm:pt-20">
          <p className="animate-fade-in text-[11px] tracking-[0.22em] text-primary uppercase">
            Photograph in · painted artwork out
          </p>
          <h1 className="animate-rise font-display mt-4 text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
            Turn an ordinary photograph into a hand-painted film still.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            A real generative AI model repaints your photo as a hand-painted animation artwork —
            your face, pose, clothes and setting stay recognisably yours, in rich cinematic colour
            instead of a pale filter.
          </p>
          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Genuine AI generation, not a filter
            </li>
            <li className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-primary" />
              Your photo isn't stored or published
            </li>
            <li className="flex items-center gap-2">
              <Download className="h-4 w-4 text-primary" />
              Download the full-size artwork
            </li>
          </ul>
        </section>

        <section id="studio" className="scroll-mt-24">
          <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
            <div className="flex flex-col gap-5">
              <div className="rounded-3xl border border-border bg-card/80 p-5 shadow-sm">
                <p className="font-display text-sm tracking-[0.14em] text-muted-foreground uppercase">
                  1 · Your photograph
                </p>
                <div className="mt-3">
                  {photoUrl ? (
                    <div className="overflow-hidden rounded-2xl border border-border">
                      <img src={photoUrl} alt="The photograph you uploaded" className="h-56 w-full object-cover" />
                      <div className="flex items-center justify-between gap-3 border-t border-border bg-background/60 px-3 py-2">
                        <p className="truncate text-xs text-muted-foreground">
                          {file?.name}
                          {dims ? ` · ${dims.width}×${dims.height}` : ""}
                        </p>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={reset}
                          disabled={busy}
                          className="shrink-0 text-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <UploadDropzone onFile={handleFile} disabled={busy} />
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-card/80 p-5 shadow-sm">
                <p className="font-display text-sm tracking-[0.14em] text-muted-foreground uppercase">
                  2 · How painted
                </p>
                <div className="mt-3">
                  <StrengthControl value={strength} onChange={setStrength} disabled={busy} />
                </div>
              </div>

              <Button
                size="lg"
                onClick={generate}
                disabled={busy || !file}
                className="h-14 w-full rounded-2xl bg-primary text-base font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Painting… {elapsed}s
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate artwork
                  </>
                )}
              </Button>
              <p className="-mt-2 text-center text-xs text-muted-foreground">
                Usually 20–60 seconds. Identity and composition are preserved as closely as the
                model manages — results vary, so we never promise a perfect match.
              </p>
            </div>

            <div className="rounded-3xl border border-border bg-card/80 p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="font-display text-sm tracking-[0.14em] text-muted-foreground uppercase">
                  3 · Your artwork
                </p>
                {stage === "done" && (
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">
                    Ready
                  </span>
                )}
              </div>

              <div className="mt-4">
                {busy ? (
                  <div className="flex h-[420px] flex-col items-center justify-center gap-5 rounded-2xl border border-border bg-muted/40 p-6">
                    {artwork ? (
                      <div className="relative h-full w-full overflow-hidden rounded-xl bg-background">
                        <img
                          src={artwork}
                          alt="Your artwork as it is being painted"
                          className={`h-full w-full object-contain transition-[filter] duration-700 ${isFinal ? "blur-0" : "blur-2xl"}`}
                        />
                      </div>
                    ) : (
                      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <p className="font-display text-lg">Mixing the paints…</p>
                        <p className="max-w-xs text-sm text-muted-foreground">
                          The first preview appears while the rest is still drying.
                        </p>
                      </div>
                    )}
                    <div className="w-full max-w-sm">
                      <Progress value={Math.min(94, 6 + elapsed * 1.6)} className="h-1.5" />
                      <p className="mt-2 text-center text-xs text-muted-foreground">
                        {elapsed}s elapsed
                      </p>
                    </div>
                  </div>
                ) : stage === "done" && artwork && photoUrl ? (
                  <div className="animate-fade-in">
                    <BeforeAfter beforeUrl={photoUrl} afterUrl={artwork} className="h-[420px]" />
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button onClick={download} className="rounded-xl bg-primary text-primary-foreground hover:bg-primary/90">
                        <Download className="h-4 w-4" />
                        Download PNG
                      </Button>
                      <Button variant="outline" onClick={generate} className="rounded-xl">
                        <RefreshCw className="h-4 w-4" />
                        Regenerate
                      </Button>
                      <Button variant="ghost" onClick={reset} className="rounded-xl">
                        <Trash2 className="h-4 w-4" />
                        Start over
                      </Button>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Drag the handle to compare. Regenerate keeps the same photo and strength but
                      paints a fresh take.
                    </p>
                  </div>
                ) : error ? (
                  <div className="flex h-[420px] items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
                    <div className="max-w-sm text-center">
                      <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-destructive/15 text-destructive">
                        <AlertTriangle className="h-5 w-5" />
                      </span>
                      <p className="font-display mt-3 text-lg">That one didn't work</p>
                      <p className="mt-2 text-sm break-words text-muted-foreground">{error}</p>
                      <div className="mt-4 flex justify-center gap-2">
                        {file && (
                          <Button variant="outline" onClick={generate} className="rounded-xl">
                            <RefreshCw className="h-4 w-4" />
                            Try again
                          </Button>
                        )}
                        <Button variant="ghost" onClick={reset} className="rounded-xl">
                          Start over
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : photoUrl ? (
                  <div className="flex h-[420px] flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-muted/40 p-6 text-center">
                    <img
                      src={photoUrl}
                      alt="Your uploaded photograph, waiting to be painted"
                      className="max-h-full rounded-xl border border-border object-contain"
                    />
                    <p className="text-sm text-muted-foreground">
                      Looking good. Press <span className="text-foreground">Generate artwork</span>{" "}
                      when you're ready.
                    </p>
                  </div>
                ) : (
                  <div className="flex h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary">
                      <Sparkles className="h-5 w-5" />
                    </span>
                    <p className="font-display text-lg">Your artwork will appear here</p>
                    <p className="max-w-xs text-sm text-muted-foreground">
                      Upload a photograph on the left, choose how strongly to illustrate it, then
                      press Generate.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="mt-20 scroll-mt-24">
          <h2 className="font-display text-center text-3xl font-semibold tracking-tight">
            How it works
          </h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                title: "You upload a photo",
                body: "JPG, PNG or WEBP up to 12 MB. It stays in your browser until you press Generate.",
              },
              {
                title: "The AI repaints it",
                body: "Your photo and a carefully written instruction go to a cloud image model that paints the artwork — no filters, no effects applied in your browser.",
              },
              {
                title: "You compare and keep it",
                body: "Drag the handle to see photo versus artwork, regenerate for a fresh take, then download the full-size PNG.",
              },
            ].map((step, index) => (
              <li
                key={step.title}
                className="rounded-2xl border border-border bg-card/70 p-5 shadow-sm"
              >
                <span className="font-display grid h-8 w-8 place-items-center rounded-full bg-primary text-sm text-primary-foreground">
                  {index + 1}
                </span>
                <p className="font-display mt-3 text-lg">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="privacy" className="mt-16 scroll-mt-24">
          <div className="rounded-3xl border border-border bg-card/80 p-7 shadow-sm">
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              What happens to your photograph
            </h2>
            <div className="mt-4 grid gap-6 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
              <p>
                Your photo is sent to the AI model only when you press Generate, and it is used for
                that one painting. Nothing is saved to a database, nothing is added to a public
                gallery, and we don't keep a copy of your images on our side.
              </p>
              <p>
                Because the painting is made by an external AI provider, that provider processes the
                image while generating it. We ask it to keep your face, pose, clothes and setting
                intact — it does its best, and occasionally a detail shifts, so check the result
                before sharing it.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <p className="font-display text-foreground">GhibliDiffusion</p>
          <p>Hand-painted in the cloud · your photo stays yours</p>
        </div>
      </footer>
    </div>
  );
}
