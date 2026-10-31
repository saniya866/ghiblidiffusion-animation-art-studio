import { describe, expect, it } from "vitest";

import {
  ImageBackendNotConfigured,
  resolveImageConfig,
} from "./image-gateway.server";

describe("resolveImageConfig", () => {
  it("uses the Lovable AI gateway when only LOVABLE_API_KEY is present", () => {
    const config = resolveImageConfig({ LOVABLE_API_KEY: "k" });
    expect(config.baseURL).toBe("https://ai.gateway.lovable.dev");
    expect(config.model).toBe("openai/gpt-image-2.5-sunburst");
    expect(config.apiKey).toBe("k");
  });

  it("prefers a direct OpenAI key and its own model id when both are set", () => {
    const config = resolveImageConfig({
      OPENAI_API_KEY: "sk-x",
      OPENAI_IMAGE_MODEL: "gpt-image-1",
      LOVABLE_API_KEY: "k",
    });
    expect(config.baseURL).toBe("https://api.openai.com");
    expect(config.model).toBe("gpt-image-1");
    expect(config.apiKey).toBe("sk-x");
  });

  it("refuses to guess an OpenAI model id", () => {
    expect(() => resolveImageConfig({ OPENAI_API_KEY: "sk-x" })).toThrow(
      ImageBackendNotConfigured,
    );
    expect(() => resolveImageConfig({ OPENAI_API_KEY: "sk-x" })).toThrow(/OPENAI_IMAGE_MODEL/);
  });

  it("explains what to add when nothing is configured", () => {
    expect(() => resolveImageConfig({})).toThrow(/LOVABLE_API_KEY/);
  });
});
