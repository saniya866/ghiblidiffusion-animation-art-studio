/**
 * Server-only image backend module.
 *
 * Imported only by routes under src/routes/api/. The API key is read from the
 * server environment inside the handler and never reaches the browser.
 *
 * Two backends, picked by which env vars exist:
 *   1. OPENAI_API_KEY (+ OPENAI_IMAGE_MODEL)  -> OpenAI's own images API
 *   2. LOVABLE_API_KEY                        -> Lovable's AI gateway
 * So the same code runs in the Lovable preview and on a self-hosted deploy.
 */

export type ImageConfig = {
  baseURL: string;
  apiKey: string;
  model: string;
  format: "openai" | "gemini-chat" | "generate-content" | "cloudflare-input";
};

export const GATEWAY_BASE_URL = "https://ai.gateway.lovable.dev";
export const GATEWAY_MODEL = "openai/gpt-image-2.5-sunburst";
export const OPENAI_BASE_URL = "https://api.openai.com";

/** Defaults used when the app talks to the Lovable AI gateway. */
export const imageSettings: Omit<ImageConfig, "apiKey"> = {
  baseURL: GATEWAY_BASE_URL,
  model: GATEWAY_MODEL,
  format: "openai",
};

export class ImageBackendNotConfigured extends Error {}

/**
 * Chooses the image backend from the environment. Throws
 * ImageBackendNotConfigured with a message the user can act on.
 */
export function resolveImageConfig(
  env: Record<string, string | undefined> = process.env,
): ImageConfig {
  const openaiKey = env["OPENAI_API_KEY"];
  if (openaiKey) {
    const model = env["OPENAI_IMAGE_MODEL"];
    if (!model) {
      throw new ImageBackendNotConfigured(
        "OPENAI_API_KEY is set, but OPENAI_IMAGE_MODEL is missing. Set OPENAI_IMAGE_MODEL to an image model your OpenAI account can use.",
      );
    }
    return { baseURL: OPENAI_BASE_URL, apiKey: openaiKey, model, format: "openai" };
  }

  const lovableKey = env["LOVABLE_API_KEY"];
  if (lovableKey) {
    return { ...imageSettings, apiKey: lovableKey };
  }

  throw new ImageBackendNotConfigured(
    "No image backend configured. Add LOVABLE_API_KEY, or OPENAI_API_KEY plus OPENAI_IMAGE_MODEL, to your environment variables.",
  );
}

export function generateImage(config: ImageConfig, prompt: string, stream = true, signal?: AbortSignal) {
  let input: Record<string, unknown>;
  switch (config.format) {
    case "openai":
      input = { prompt, ...(stream ? { partial_images: 1 } : {}) };
      break;
    case "cloudflare-input":
      input = { input: { prompt } };
      break;
    case "generate-content":
      input = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      };
      break;
    default:
      input = {
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"],
      };
  }
  return fetch(`${config.baseURL}/v1/images/generations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: config.model, ...input, ...(stream ? { stream: true } : {}) }),
    signal: signal ?? null,
  });
}

export async function editImage(config: ImageConfig, form: FormData, signal?: AbortSignal) {
  const streaming = form.get("stream") !== "false";
  if (config.format === "openai") {
    form.set("model", config.model);
    if (streaming) {
      form.set("stream", "true");
      if (!form.has("partial_images")) form.set("partial_images", "1");
    } else {
      form.delete("stream");
      form.delete("partial_images");
    }
    return fetch(`${config.baseURL}/v1/images/edits`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}` },
      body: form,
      signal: signal ?? null,
    });
  }

  const prompt = form.get("prompt");
  const images = [...form.entries()]
    .filter(([name, value]) => (name === "image" || name === "image[]") && value instanceof File)
    .map(([, value]) => value as File);
  if (typeof prompt !== "string" || !prompt.trim() || images.length === 0) {
    return new Response("An image and edit instruction are required", { status: 400 });
  }
  const encoded = await Promise.all(
    images.map(async (image) => {
      const bytes = new Uint8Array(await image.arrayBuffer());
      const data = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
      return { mimeType: image.type, data, url: `data:${image.type};base64,${data}` };
    }),
  );
  let input: Record<string, unknown>;
  switch (config.format) {
    case "cloudflare-input":
      input = { input: { prompt, image: encoded.map(({ url }) => url) } };
      break;
    case "generate-content":
      input = {
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }, ...encoded.map(({ mimeType, data }) => ({ inlineData: { mimeType, data } }))],
          },
        ],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      };
      break;
    default:
      input = {
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              ...encoded.map(({ url }) => ({ type: "image_url", image_url: { url } })),
            ],
          },
        ],
        modalities: ["image", "text"],
      };
  }
  return fetch(`${config.baseURL}/v1/images/generations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: config.model, ...input, ...(streaming ? { stream: true } : {}) }),
    signal: signal ?? null,
  });
}
