/**
 * Browser-safe helpers: upload validation, output sizing, and the prompt that
 * actually drives the AI transformation. Nothing here touches a key or a
 * server module.
 */

export const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
export const ACCEPT_ATTR = "image/jpeg,image/png,image/webp";
export const MAX_BYTES = 12 * 1024 * 1024;

export function validateImageFile(file: File): string | null {
  const looksAccepted =
    ACCEPTED_TYPES.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!looksAccepted) {
    return "That file type isn't supported. Please upload a JPG, PNG or WEBP image.";
  }
  if (file.size > MAX_BYTES) {
    return `That image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please upload one under 12 MB.`;
  }
  if (file.size < 1024) {
    return "That file looks empty. Please choose a real photo.";
  }
  return null;
}

/** Keeps the framing of the uploaded photo by matching the output canvas to it. */
export function outputSizeFor(width: number, height: number): "1536x1024" | "1024x1536" | "1024x1024" {
  if (!width || !height) return "1024x1024";
  const ratio = width / height;
  if (ratio > 1.15) return "1536x1024";
  if (ratio < 0.87) return "1024x1536";
  return "1024x1024";
}

export type StrengthTier = { label: string; blurb: string };

export function strengthTier(strength: number): StrengthTier {
  if (strength <= 3) {
    return {
      label: "Subtle",
      blurb: "Mostly your photograph — a light painterly finish, softened edges and a warm colour grade.",
    };
  }
  if (strength <= 7) {
    return {
      label: "Balanced",
      blurb: "A true illustration: people and background hand-painted, identity and composition unchanged.",
    };
  }
  return {
    label: "Full illustration",
    blurb: "A complete repaint — a finished animation painting, still unmistakably your photo.",
  };
}

function strengthInstruction(strength: number): string {
  if (strength <= 3) {
    return "ILLUSTRATION STRENGTH — SUBTLE: apply a light illustration pass. Keep most of the photographic detail and realism, and add only a gentle painterly finish, softened edges, light paper grain and the colour grade described below.";
  }
  if (strength <= 7) {
    return "ILLUSTRATION STRENGTH — BALANCED: apply a balanced illustration pass. People and background must read clearly as hand-painted animation artwork, while facial identity, pose, clothing, composition and location stay unmistakably the same photograph.";
  }
  return "ILLUSTRATION STRENGTH — FULL: apply a full illustration pass. Repaint the entire frame as a finished animation painting with rich gouache backgrounds and painterly characters, still preserving facial identity, pose, clothing, composition and location.";
}

export function buildPrompt(strength: number): string {
  return [
    "Transform this photograph into a hand-painted animated fantasy film still.",
    "",
    "PRESERVE EXACTLY — none of this may change:",
    "- the same people and the same number of people, each with their recognizable facial identity: face shape, eyes, nose, mouth, skin tone, hair colour, hairstyle and hairline",
    "- each person's facial expression, pose, gesture and body position",
    "- clothing, jewellery, glasses, hats and other accessories",
    "- the original composition, camera angle, crop, framing and perspective",
    "- the background, location, architecture, furniture and important objects, all still recognizable",
    "",
    "PAINTING STYLE:",
    "- traditional hand-painted cel animation: flat painterly shapes for people, soft watercolour and gouache washes for the background",
    "- visible brush texture and paper grain, gentle hand-drawn linework, slightly softened edges",
    "- warm golden sunlight, deep lush greens, natural sky blues, earthy browns, rich natural shadows, vibrant flowers and foliage",
    "- balanced highlights, vivid but natural colour — absolutely NOT washed-out pastel, NOT a faded vintage filter, NOT a flat cartoon sticker",
    "- no photorealistic skin pores, no 3D render look, no HDR oversharpness, no added text or watermark",
    "",
    strengthInstruction(strength),
    "",
    "Return one finished image only.",
  ].join("\n");
}
