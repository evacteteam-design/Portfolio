import { type Direction, assessIntake, isDirection, isFollowUp } from "@/lib/planner-intake";
import { createHmac } from "node:crypto";
import { playgroundInstructions, playgroundSchema } from "@/lib/playground-schema";
import { isView } from "@/lib/playground";
import { NextRequest, NextResponse } from "next/server";
import {
  buildUXSystemPrompt,
  buildUXUserPrompt,
  isUXPlatform,
  plannerResponseSchema,
  readPlannerResponse,
} from "@/lib/ux-architect";
import {
  consumeDailyBudget,
  consumeVisitorLimit,
  visitorGroup,
  type LimitResult,
} from "@/lib/ux-architect-limits";
import {
  isRecord,
  isPlanContext,
  isPlanMaterials,
  MAX_PLAN_BYTES as MAX_BODY_BYTES,
} from "@/types/ux-architect";

export const runtime = "nodejs";
// The model reasons before it answers, so generation can outlast the default function duration.
// Leave room for both rate checks, Turnstile and serializing the validated reply.
export const maxDuration = 180;

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const DEFAULT_OPENAI_MODEL = "gpt-6.1-terra";
// Includes reasoning as well as visible JSON. Auto must fit the largest allowed branch.
const outputBudget: Record<Direction, number> = {
  answer: 3_000, technical: 5_000, process: 8_000,
  prototype: 16_000, improve: 16_000, new: 16_000,
  architecture: 16_000, combined: 20_000, auto: 20_000,
};
const MIN_RECOVERY_MS = 45_000;
const PROVIDER_TIMEOUT_MS = 150_000;
const TURNSTILE_TIMEOUT_MS = 5_000;
// Billing problems also return 429, but retrying won't help until credits or limits change.
const BILLING_ERROR_CODES = new Set([
  "insufficient_quota",
  "credit_balance_exhausted",
  "organization_spend_limit_exceeded",
  "project_spend_limit_exceeded",
  "organization_usage_limit_exceeded",
]);

const MAX_TURNSTILE_TOKEN_LENGTH = 2_048;
const JSON_CONTENT_TYPE = /^application\/json\s*(?:;|$)/i;
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

// `next dev` doesn't apply the usage caps, so it must only answer this machine. Binding it to
// 127.0.0.1 keeps other devices out; this also rejects a DNS-rebinding page that reaches
// localhost under its own hostname.
function isRemoteDevRequest(request: NextRequest): boolean {
  if (process.env.NODE_ENV !== "development") return false;

  const host = request.headers.get("host") ?? request.nextUrl.host;
  return !LOCAL_HOSTNAMES.has(host.replace(/:\d+$/, "").toLowerCase());
}

function getClientAddress(request: NextRequest): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 100);

  const forwardedFor = request.headers.get("x-forwarded-for");
  const forwardedAddress = forwardedFor?.split(",").at(-1)?.trim();
  return forwardedAddress ? forwardedAddress.slice(0, 100) : "unknown";
}

// Lets OpenAI trace abusive prompts to one visitor instead of to this whole API key. Keying the hash
// with the API key keeps the visitor's address from being recovered by trying every IPv4 address.
function safetyIdentifier(address: string, apiKey: string): string {
  return createHmac("sha256", apiKey).update(visitorGroup(address)).digest("hex");
}

// Browsers cannot forge these headers. A cross-origin page can still send a "simple" POST without a
// CORS preflight, which would otherwise spend generations through its visitors' browsers.
function isCrossSiteRequest(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite !== "same-origin";

  // Older browsers send no fetch metadata, so fall back to comparing the Origin with this host.
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const ownHosts = new Set([
    request.nextUrl.host,
    request.headers.get("host"),
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim(),
  ]);
  try {
    return !ownHosts.has(new URL(origin).host);
  } catch {
    return true;
  }
}

// Returns null once the body passes the size limit. Content-Length can be missing or wrong, so
// the bytes actually received are what get counted.
async function readBody(request: NextRequest): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";

  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    bytes += chunk.value.byteLength;
    if (bytes > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(chunk.value, { stream: true });
  }
  return text + decoder.decode();
}

// A limiter that can't be reached must stop generation rather than let it run uncapped.
async function checkLimit(consume: () => Promise<LimitResult>): Promise<LimitResult | null> {
  try {
    return await consume();
  } catch (error) {
    console.error("UX Architect usage limiter failed:", error);
    return null;
  }
}

function limiterUnavailable() {
  return NextResponse.json(
    { error: "Generation is temporarily unavailable. Please try again." },
    { status: 503 },
  );
}

type TurnstileResult = {
  success: boolean;
  action?: string;
  hostname?: string;
};

function getTurnstileHostnames(): string[] {
  return (process.env.TURNSTILE_ALLOWED_HOSTNAMES ?? "")
    .split(",")
    .map((hostname) => hostname.trim().toLowerCase())
    .filter(Boolean);
}

async function verifyTurnstile(token: string, secret: string): Promise<TurnstileResult | null> {
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Turnstile returned status ${response.status}.`);

    const payload: unknown = await response.json();
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("success" in payload) ||
      typeof payload.success !== "boolean"
    ) {
      throw new Error("Turnstile returned an invalid response.");
    }
    return {
      success: payload.success,
      action: "action" in payload && typeof payload.action === "string" ? payload.action : undefined,
      hostname:
        "hostname" in payload && typeof payload.hostname === "string"
          ? payload.hostname.toLowerCase()
          : undefined,
    };
  } catch (error) {
    console.error("UX Architect: Turnstile verification failed:", error);
    return null;
  }
}

// Visitors only see a generic message, so the local dev server says which setting to fix instead.
function describeSetupProblem(
  failure: { status: number; code?: string; message?: string; billing: boolean },
  model: string,
): string | undefined {
  if (process.env.NODE_ENV !== "development") return undefined;

  if (failure.status === 401) {
    const reason = failure.code === "expired_secret_key"
      ? "The local OpenAI key has expired."
      : "OpenAI rejected the local key.";
    return `${reason} Update OPENAI_API_KEY in .env.local and restart the dev server. Vercel settings only apply to deployments.`;
  }
  if (failure.code === "model_not_found") {
    return `OpenAI can't use the model "${model}". Set OPENAI_MODEL in .env.local to a model your account can access, then restart the dev server.`;
  }
  if (failure.billing) {
    return `OpenAI reports a billing problem (${failure.code}). Check the credit balance and spend limits in your OpenAI account.`;
  }
  return `OpenAI returned ${failure.status}${failure.code ? ` ${failure.code}` : ""}: ${failure.message ?? "no details"}`;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Reasoning items come before the message item, whose content holds the JSON or a refusal.
function getResponseOutput(payload: Record<string, unknown>): { text: string; refused: boolean } {
  let text = "";
  let refused = false;
  if (!Array.isArray(payload.output)) return { text, refused };

  for (const item of payload.output) {
    if (!isRecord(item) || item.type !== "message" || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      if (!isRecord(part)) continue;
      if (part.type === "refusal") refused = true;
      if (part.type === "output_text" && typeof part.text === "string") text += part.text;
    }
  }
  return { text, refused };
}

// Counts show which section failed validation without logging generated content.
function describeBriefShape(value: unknown) {
  if (!isRecord(value)) return typeof value;
  const count = (list: unknown) => (Array.isArray(list) ? list.length : null);
  return {
    adviceSteps: count(isRecord(value.quickAnswer) ? value.quickAnswer.steps : undefined),
    personas: count(value.personas),
    journeyStages: count(value.journey),
    blocksPerScreen: Array.isArray(value.wireframes)
      ? value.wireframes.map((screen) => (isRecord(screen) ? count(screen.blocks) : null))
      : null,
  };
}

export async function POST(request: NextRequest) {
  if (isRemoteDevRequest(request)) {
    return NextResponse.json(
      { error: "The development server only accepts requests from localhost." },
      { status: 403 },
    );
  }
  if (isCrossSiteRequest(request)) {
    return NextResponse.json({ error: "Requests must come from this site." }, { status: 403 });
  }

  // A cross-origin page can only send JSON after a CORS preflight, which this route never allows.
  if (!JSON_CONTENT_TYPE.test(request.headers.get("content-type") ?? "")) {
    return NextResponse.json({ error: "Request must be JSON." }, { status: 415 });
  }

  let body: unknown;
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    const text = contentLength > MAX_BODY_BYTES ? null : await readBody(request);
    if (text === null) {
      return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Request must be valid JSON." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("idea" in body) ||
    typeof body.idea !== "string" ||
    ("playground" in body && (body.playground !== true || body.idea.length > 4000 ||
      "materials" in body || "context" in body || "followUp" in body || "direction" in body)) ||
    ("materials" in body && !isPlanMaterials(body.materials)) ||
    (!body.idea.trim() && !("materials" in body && isPlanMaterials(body.materials) && body.materials.length > 0)) ||
    ("platform" in body && body.platform !== "Recommend" && !isUXPlatform(body.platform)) ||
    ("direction" in body && !isDirection(body.direction)) ||
    ("followUp" in body && !isFollowUp(body.followUp)) ||
    ("context" in body && !isPlanContext(body.context)) ||
    ("turnstileToken" in body &&
      (typeof body.turnstileToken !== "string" ||
        body.turnstileToken.length > MAX_TURNSTILE_TOKEN_LENGTH))
  ) {
    return NextResponse.json(
      { error: "Describe the problem or add readable notes. Check the format of any supporting material." },
      { status: 400 },
    );
  }

  const context = "context" in body && isPlanContext(body.context) ? body.context : {};
  const materials = "materials" in body && isPlanMaterials(body.materials) ? body.materials : [];
  const followUp = "followUp" in body && isFollowUp(body.followUp) ? body.followUp : undefined;
  const playground = "playground" in body;
  const { direction, reply } = assessIntake({
    idea: body.idea, context, materials, followUp,
    direction: playground ? "prototype" : "direction" in body && isDirection(body.direction) ? body.direction : "auto",
  });
  if (reply) return NextResponse.json({ reply });

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI generation isn't configured yet. You can still explore the sample plan." },
      { status: 503 },
    );
  }
  const model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const turnstileHostnames = getTurnstileHostnames();
  if (
    process.env.NODE_ENV === "production" &&
    (!turnstileSecret || turnstileHostnames.length === 0)
  ) {
    console.error("UX Architect: Turnstile is not configured for production.");
    return limiterUnavailable();
  }

  // Count attempts before verification to bound requests made to the challenge provider too.
  const clientAddress = getClientAddress(request);
  const visitor = await checkLimit(() => consumeVisitorLimit(clientAddress));
  if (!visitor) return limiterUnavailable();
  if (!visitor.allowed) {
    return NextResponse.json(
      {
        error:
          "This network has reached its request limit for 24 hours. Try again later or explore the sample plan.",
      },
      { status: 429, headers: { "Retry-After": String(visitor.retryAfterSeconds) } },
    );
  }

  if (process.env.NODE_ENV === "production") {
    if (!turnstileSecret) return limiterUnavailable();
    const token = "turnstileToken" in body ? body.turnstileToken : undefined;
    if (typeof token !== "string" || token.length === 0) {
      return NextResponse.json({ error: "Complete the security check and try again." }, { status: 403 });
    }

    const verification = await verifyTurnstile(token, turnstileSecret);
    if (!verification) return limiterUnavailable();
    if (
      !verification.success ||
      verification.action !== "ux_architect" ||
      !verification.hostname ||
      !turnstileHostnames.includes(verification.hostname)
    ) {
      return NextResponse.json({ error: "Security verification failed. Please try again." }, { status: 403 });
    }
  }

  // The visitor check runs first so blocked visitors can't drain the budget shared by everyone.
  const budget = await checkLimit(consumeDailyBudget);
  if (!budget) return limiterUnavailable();
  if (!budget.allowed) {
    // Log once per window rather than on every blocked request.
    if (budget.count === budget.limit + 1) {
      console.warn("UX Architect: the daily generation limit was reached.", {
        limit: budget.limit,
      });
    }
    return NextResponse.json(
      {
        error:
          "Today's free AI generations have all been used. Please come back tomorrow, or explore the sample plan.",
      },
      { status: 503, headers: { "Retry-After": String(budget.retryAfterSeconds) } },
    );
  }

  const deadline = AbortSignal.timeout(PROVIDER_TIMEOUT_MS);
  const expires = Date.now() + PROVIDER_TIMEOUT_MS;
  const prompt = playground ? playgroundInstructions : buildUXSystemPrompt("platform" in body && isUXPlatform(body.platform) ? body.platform : "Recommend", direction, !!followUp);
  const input = playground ? body.idea.trim() : buildUXUserPrompt(body.idea.trim(), context, materials, followUp);
  const identifier = safetyIdentifier(clientAddress, apiKey);
  // One visitor action, one deadline, at most two budgeted provider requests.
  // Never concatenate partial JSON or replay untrusted output as instructions.
  let recovery = "";
  for (let attempt = 1; ; attempt++) {
    if (request.signal.aborted) return new NextResponse(null, { status: 499 });
    if (deadline.aborted) return NextResponse.json({ error: "Generation took too long." }, { status: 504 });
    const response = await generate(attempt, prompt + recovery);
    if (response instanceof NextResponse) return response;
    const { requestId, truncated } = response;
    let issue = "reply";
    if (!truncated) {
      const result = playground
        ? (isView(response.raw) ? { view: response.raw } : null)
        : readPlannerResponse(response.raw, direction, !!followUp, path => { issue = path; });
      if (result) return NextResponse.json(result);
    }
    console.warn("Planner generation needs recovery", {
      model, direction, requestId, attempt, elapsedMs: PROVIDER_TIMEOUT_MS - (expires - Date.now()),
      ...response.usage,
      ...(truncated ? { issue: "max_output_tokens" } : {
        issue, shape: describeBriefShape(isRecord(response.raw) ? response.raw.reply : response.raw),
      }),
    });
    if (request.signal.aborted) return new NextResponse(null, { status: 499 });
    if (attempt === 2 || expires - Date.now() < MIN_RECOVERY_MS || !(await checkLimit(consumeDailyBudget))?.allowed) {
      return NextResponse.json(
        { error: truncated ? "The brief was cut off before it finished. Please try again."
          : "The AI service returned an incomplete brief. Please try again." },
        { status: 502, headers: { "X-Planner-Error": truncated ? "output_limit" : "invalid_plan" } },
      );
    }
    if (playground) {
      recovery = "\nStart over with a smaller screen. Use distinct short labels, options only for choices and data only for charts or records. Put confirmation last.";
      continue;
    }
    recovery = "\n" + (truncated ? "The previous output reached its token limit."
      : "The previous response failed validation at " + issue + ".")
      + " Start fresh. Preserve the requested format, functional requirements, named resources and numbers. "
      + "Use one short sentence per field. Choose the smallest allowed lists and only essential examples. "
      + "Fill required fields, use distinct names and check all references. For calculations use exact labels of earlier numeric inputs, selections with amounts, or calculated results.";
  }

  async function generate(attempt: number, instructions: string) {
    const retry = attempt === 2;
    const schema = playground ? playgroundSchema : plannerResponseSchema(direction, !!followUp, retry);
    const limit = (playground ? 3600 : outputBudget[direction]) + (retry ? 2_000 : 0);
    let providerResponse: Response;
    let providerPayload: unknown;
    try {
      providerResponse = await fetch(OPENAI_RESPONSES_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          instructions,
          input,
          max_output_tokens: limit,
          reasoning: { effort: retry && model === DEFAULT_OPENAI_MODEL ? "none" : "low" },
          // Each brief is returned once and never retrieved later, so don't keep it as application state.
          store: false,
          safety_identifier: identifier,
          text: {
            format: {
              type: "json_schema",
              name: playground ? "component_playground" : "ux_architecture",
              strict: true,
              schema,
            },
          },
        }),
        signal: AbortSignal.any([request.signal, deadline]),
      });
      providerPayload = parseJson(await providerResponse.text());
    } catch (error) {
      if (request.signal.aborted) return new NextResponse(null, { status: 499 });
      // A deadline during the response body can surface as AbortError instead.
      const timedOut = deadline.aborted || (error instanceof Error && error.name === "TimeoutError");
      console.error("Planner generation interrupted", { direction, timedOut });
      return NextResponse.json(
        {
          error: timedOut
            ? "Generation took too long. Please try again."
            : "The AI service is temporarily unreachable. Please try again.",
        },
        { status: timedOut ? 504 : 502 },
      );
    }

    const requestId = providerResponse.headers.get("x-request-id");
    if (!providerResponse.ok) {
      const providerError =
        isRecord(providerPayload) && isRecord(providerPayload.error) ? providerPayload.error : {};
      const errorType = typeof providerError.type === "string" ? providerError.type : undefined;
      const errorCode = typeof providerError.code === "string" ? providerError.code : undefined;
      // Provider messages can echo credential fragments. Keep them out of production logs.
      const errorMessage = process.env.NODE_ENV === "development" && typeof providerError.message === "string"
        ? providerError.message.slice(0, 300).replace(/sk-[\w*-]+/g, "[redacted]")
        : undefined;
      console.error("UX Architect: OpenAI API returned an error.", {
        status: providerResponse.status,
        type: errorType,
        code: errorCode,
        model,
        requestId,
      });
      const billing =
        BILLING_ERROR_CODES.has(errorType ?? "") || BILLING_ERROR_CODES.has(errorCode ?? "");
      // A rejected key or an unusable model fails every request until the setup changes.
      const unavailable =
        billing ||
        providerResponse.status === 401 ||
        providerResponse.status === 403 ||
        errorCode === "model_not_found";
      const busy =
        !unavailable && (providerResponse.status === 429 || providerResponse.status >= 500);
      const setupProblem = describeSetupProblem(
        {
          status: providerResponse.status,
          code: errorCode ?? errorType,
          message: errorMessage,
          billing,
        },
        model,
      );
      return NextResponse.json(
        {
          error:
            setupProblem ??
            (unavailable
              ? "AI generation is temporarily unavailable. You can still explore the sample plan."
              : busy
                ? "The AI service is busy right now. Please try again in a minute."
                : "The AI service couldn't generate a brief right now. Please try again."),
        },
        { status: unavailable || busy ? 503 : 502 },
      );
    }

    if (!isRecord(providerPayload)) {
      console.error("UX Architect: OpenAI API returned an unreadable response.", { model, requestId });
      return NextResponse.json(
        { error: "The AI service returned an unreadable response. Please try again." },
        { status: 502 },
      );
    }

    const status = providerPayload.status;
    const incompleteReason = isRecord(providerPayload.incomplete_details)
      ? providerPayload.incomplete_details.reason
      : undefined;
    const output = getResponseOutput(providerPayload);
    if (output.refused || incompleteReason === "content_filter") {
      console.warn("UX Architect: OpenAI declined to generate a brief.", {
        model,
        requestId,
        incompleteReason,
      });
      return NextResponse.json(
        { error: "This request couldn't be answered. Try rephrasing it." },
        { status: 422 },
      );
    }
    const tokens = isRecord(providerPayload.usage) ? providerPayload.usage : {};
    const details = isRecord(tokens.output_tokens_details) ? tokens.output_tokens_details : {};
    const usage = {
      limit,
      outputTokens: typeof tokens.output_tokens === "number" ? tokens.output_tokens : undefined,
      reasoningTokens: typeof details.reasoning_tokens === "number" ? details.reasoning_tokens : undefined,
    };
    if (incompleteReason === "max_output_tokens") {
      return { truncated: true as const, requestId, usage };
    }
    if (status !== "completed") {
      console.error("UX Architect: OpenAI response didn't complete.", {
        model,
        requestId,
        status,
        incompleteReason,
      });
      return NextResponse.json(
        { error: "The AI service couldn't generate a brief right now. Please try again." },
        { status: 502 },
      );
    }
    return { truncated: false as const, raw: parseJson(output.text), requestId, usage };
  }
}
