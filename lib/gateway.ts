// Vercel AI Gateway: the third grader, used only when both Google models are out for the day.
// It runs on Vercel's free $5 monthly credit. With no credit left it answers 402 and nothing is
// charged. Never buy credits or turn on auto top-up (Ben, 2026-12-22).
// The two Lite models aren't on Vercel's free tier; these are. The free tier allows 5 requests a
// minute per model and provider, and a grade needs 6 or 7. Refused requests count too.
// Text: several providers serve it, so grades don't queue. On res2 it lands 5.7 points off the
// lead model on average (worst 13), 10 of 10 answered (2026-12-22).
export const GATEWAY_MODEL = "openai/gpt-oss-120b";
// Files (a PDF resume): the model above can't read them. About one grade a minute.
export const GATEWAY_FILES = "google/gemini-2.5-flash";
// The writing and photo parts.
export const GATEWAY_WRITER = "google/gemini-2.5-flash-lite";
export const onGateway = (model: string) => model.includes("/");

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };
type Ask = { model: string; system: string; parts: Part[]; schema: Record<string, unknown>; temperature: number; signal: AbortSignal; token: string };

export async function askGateway({ model, system, parts, schema, temperature, signal, token }: Ask) {
  const content = parts.map((p) => {
    if ("text" in p) return { type: "text", text: p.text };
    const url = `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`;
    return p.inlineData.mimeType.startsWith("image/")
      ? { type: "image_url", image_url: { url } }
      : { type: "file", file: { data: p.inlineData.data, media_type: p.inlineData.mimeType, filename: "resume.pdf" } };
  });
  const noThinking = { thinkingConfig: { thinkingBudget: 0 } };
  const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
    method: "POST",
    signal,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content },
      ],
      temperature,
      response_format: { type: "json_schema", json_schema: { name: "grade", schema } },
      // Whoever serves it may not train on the profile. Groq is left out: it rejects our schema.
      providerOptions: { gateway: { disallowPromptTraining: true, ...(model === GATEWAY_MODEL ? { only: ["baseten", "bedrock", "cerebras", "parasail"] } : {}) }, ...(model.startsWith("google/") ? { google: noThinking, vertex: noThinking } : {}) },
      ...(model.startsWith("google/") ? {} : { reasoning_effort: "low" }),
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = body?.error ?? {};
    // 402: the month's credit is gone. 403: Vercel won't serve this model for free. Both mean "out".
    const out = res.status === 402 || res.status === 403;
    throw Object.assign(new Error(`${out ? "free credit unavailable: " : ""}${e.type ?? ""} ${e.message ?? ""}`), { status: res.status });
  }
  return {
    text: body.choices?.[0]?.message?.content as string | undefined,
    usageMetadata: { candidatesTokenCount: body.usage?.completion_tokens, thoughtsTokenCount: body.usage?.completion_tokens_details?.reasoning_tokens },
    cost: Number(body.usage?.cost ?? 0),
  };
}
