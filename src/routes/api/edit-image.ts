import { createFileRoute } from "@tanstack/react-router";

import { editImage, resolveImageConfig, type ImageConfig } from "@/lib/image-gateway.server";

export const Route = createFileRoute("/api/edit-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let config: ImageConfig;
        try {
          config = resolveImageConfig();
        } catch (error) {
          return new Response(
            error instanceof Error ? error.message : "No image backend configured",
            { status: 500 },
          );
        }

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return new Response("A multipart upload with an image is required", { status: 400 });
        }

        const upstream = await editImage(config, form);
        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
            "Cache-Control": "no-cache",
          },
        });
      },
    },
  },
});
