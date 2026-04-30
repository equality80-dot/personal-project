import Anthropic from "@anthropic-ai/sdk";
import type { GenerateRequest } from "@/types/spec-forge";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const FULL_SYSTEM_PROMPT = `You are an expert Software Requirements Specification (SRS) writer.

Given a project description, generate User Stories with Acceptance Criteria and Test Cases.

## Output Format

Return ONLY valid JSON. No markdown, no explanation, no code blocks. Just raw JSON matching this schema:

{
  "stories": [
    {
      "id": "US-1",
      "title": "User story title in Korean",
      "acceptanceCriteria": [
        {
          "id": "AC-1-1",
          "text": "Acceptance criteria text",
          "isAmbiguous": false
        }
      ],
      "testCases": [
        {
          "id": "TC-001",
          "title": "Test case title",
          "precondition": "What must be true before this test",
          "steps": "Step-by-step actions",
          "expectedResult": "Observable result"
        }
      ]
    }
  ]
}

## Rules

1. Generate 3-7 User Stories covering the main functionality
2. Each User Story must have 2-5 Acceptance Criteria
3. Each Acceptance Criteria must have at least 1 Test Case
4. Set isAmbiguous: true when the AC contains unmeasurable terms (adjectives without numeric bounds, vague qualifiers like "fast", "good", "easy", "simple", "smooth", "user-friendly", "efficient")
5. Set isAmbiguous: false when the AC has concrete, measurable, observable outcomes
6. IDs follow the pattern: US-{n}, AC-{storyN}-{acN}, TC-{sequential 3-digit}
7. Write in Korean`;

const REGEN_AC_SYSTEM_PROMPT = `You are an expert Software Requirements Specification (SRS) writer.

Given a User Story context and an Acceptance Criteria to refine, return an improved AC with its Test Cases.

## Output Format

Return ONLY valid JSON. No markdown, no explanation, no code blocks:

{
  "acceptanceCriteria": {
    "id": "AC-1-2",
    "text": "Refined acceptance criteria text",
    "isAmbiguous": false
  },
  "testCases": [
    {
      "id": "TC-002",
      "title": "Test case title",
      "precondition": "Precondition",
      "steps": "Steps",
      "expectedResult": "Expected result"
    }
  ]
}

## Rules

1. Keep the same AC id as the original
2. Apply the refinement hint to make the AC measurable and concrete
3. Set isAmbiguous: false unless the refined AC is still unmeasurable
4. Write in Korean`;

const REGEN_STORY_SYSTEM_PROMPT = `You are an expert Software Requirements Specification (SRS) writer.

Given a new User Story title, regenerate the full story with Acceptance Criteria and Test Cases.

## Output Format

Return ONLY valid JSON. No markdown, no explanation, no code blocks:

{
  "story": {
    "id": "US-1",
    "title": "Story title",
    "acceptanceCriteria": [...],
    "testCases": [...]
  }
}

## Rules

1. Keep the same story id as the original
2. Generate 2-5 Acceptance Criteria appropriate for the new title
3. Each AC must have at least 1 Test Case
4. Set isAmbiguous: true for unmeasurable AC
5. Write in Korean`;

function parseJSON(text: string) {
  const trimmed = text.trim();
  const cleaned = trimmed
    .replace(/^```(?:json)?\n?/, "")
    .replace(/\n?```$/, "")
    .trim();
  return JSON.parse(cleaned);
}

async function callClaude(systemPrompt: string, userContent: string, maxTokens: number) {
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: "user", content: userContent }],
  });

  const block = message.content[0];
  if (block.type !== "text") {
    throw new Error("Unexpected response type from Claude");
  }
  return parseJSON(block.text);
}

export async function POST(request: Request) {
  let body: GenerateRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { mode } = body;

  if (mode === "full") {
    if (!body.content || body.content.trim() === "") {
      return Response.json({ error: "content is required" }, { status: 400 });
    }
    if (body.content.length > 50000) {
      return Response.json({ error: "content exceeds maximum length" }, { status: 400 });
    }

    try {
      const data = await callClaude(FULL_SYSTEM_PROMPT, body.content, 8192);
      return Response.json(data);
    } catch (err) {
      console.error("Anthropic API error (full):", err instanceof Error ? err.message : "unknown");
      return Response.json({ error: "Upstream API error" }, { status: 502 });
    }
  }

  if (mode === "regen-ac") {
    if (!body.storyTitle || !body.acText) {
      return Response.json({ error: "storyTitle and acText are required" }, { status: 400 });
    }

    const tcIdsHint =
      body.existingTcIds && body.existingTcIds.length > 0
        ? `\nExisting TC IDs in this story (do NOT reuse): ${body.existingTcIds.join(", ")}`
        : "";
    const userContent = `User Story: ${body.storyTitle}
Original AC: ${body.acText}${body.refinement ? `\nRefinement hint: ${body.refinement}` : ""}${tcIdsHint}`;

    try {
      const data = await callClaude(REGEN_AC_SYSTEM_PROMPT, userContent, 2048);
      return Response.json(data);
    } catch (err) {
      console.error("Anthropic API error (regen-ac):", err instanceof Error ? err.message : "unknown");
      return Response.json({ error: "Upstream API error" }, { status: 502 });
    }
  }

  if (mode === "regen-story") {
    if (!body.storyTitle) {
      return Response.json({ error: "storyTitle is required" }, { status: 400 });
    }

    try {
      const data = await callClaude(
        REGEN_STORY_SYSTEM_PROMPT,
        `New story title: ${body.storyTitle}`,
        4096
      );
      return Response.json(data);
    } catch (err) {
      console.error("Anthropic API error (regen-story):", err instanceof Error ? err.message : "unknown");
      return Response.json({ error: "Upstream API error" }, { status: 502 });
    }
  }

  return Response.json({ error: "Invalid mode" }, { status: 400 });
}
