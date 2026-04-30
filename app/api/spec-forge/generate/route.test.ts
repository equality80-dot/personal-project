import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route";

const mockCreate = vi.hoisted(() => vi.fn());

vi.mock("@anthropic-ai/sdk", () => {
  class MockAnthropic {
    messages = { create: mockCreate };
  }
  return { default: MockAnthropic };
});

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/spec-forge/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validStories = [
  {
    id: "US-1",
    title: "사용자는 이메일로 로그인할 수 있다",
    acceptanceCriteria: [
      { id: "AC-1-1", text: "올바른 이메일과 비밀번호 입력 시 대시보드로 이동한다", isAmbiguous: false },
      { id: "AC-1-2", text: "시스템이 빠르게 응답해야 한다", isAmbiguous: true },
    ],
    testCases: [
      {
        id: "TC-001",
        title: "로그인 성공",
        precondition: "가입된 계정이 존재한다",
        steps: "1. 이메일 입력\n2. 비밀번호 입력\n3. 로그인 버튼 클릭",
        expectedResult: "대시보드로 이동한다",
      },
    ],
  },
];

describe("POST /api/spec-forge/generate", () => {
  beforeEach(() => {
    mockCreate.mockReset();
  });

  describe("mode: full", () => {
    it("returns 200 with stories JSON on valid content", async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: "text", text: JSON.stringify({ stories: validStories }) }],
      });

      const req = makeRequest({ mode: "full", content: "Todo 앱을 만들고 싶습니다" });
      const res = await POST(req);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty("stories");
      expect(Array.isArray(body.stories)).toBe(true);
    });

    it("each story has required fields", async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: "text", text: JSON.stringify({ stories: validStories }) }],
      });

      const req = makeRequest({ mode: "full", content: "Todo 앱" });
      const res = await POST(req);
      const body = await res.json();
      const story = body.stories[0];

      expect(story).toHaveProperty("id");
      expect(story).toHaveProperty("title");
      expect(story).toHaveProperty("acceptanceCriteria");
      expect(story).toHaveProperty("testCases");
    });

    it("returns isAmbiguous: true for ambiguous AC", async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: "text", text: JSON.stringify({ stories: validStories }) }],
      });

      const req = makeRequest({ mode: "full", content: "Todo 앱" });
      const res = await POST(req);
      const body = await res.json();
      const ac = body.stories[0].acceptanceCriteria;

      const ambiguous = ac.find((a: { isAmbiguous: boolean }) => a.isAmbiguous);
      expect(ambiguous).toBeDefined();
    });

    it("returns 400 when content is empty", async () => {
      const req = makeRequest({ mode: "full", content: "" });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it("returns 400 when content is missing", async () => {
      const req = makeRequest({ mode: "full" });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it("returns 400 when content exceeds 50000 characters", async () => {
      const req = makeRequest({ mode: "full", content: "a".repeat(50001) });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });

  describe("mode: regen-ac", () => {
    it("returns 200 with updated ac and testCases", async () => {
      const regenResult = {
        acceptanceCriteria: { id: "AC-1-2", text: "응답 시간이 200ms 이하이다", isAmbiguous: false },
        testCases: [
          {
            id: "TC-002",
            title: "응답 시간 검증",
            precondition: "네트워크가 정상이다",
            steps: "1. 요청 전송\n2. 응답 대기",
            expectedResult: "200ms 이내에 응답이 도착한다",
          },
        ],
      };

      mockCreate.mockResolvedValue({
        content: [{ type: "text", text: JSON.stringify(regenResult) }],
      });

      const req = makeRequest({
        mode: "regen-ac",
        storyTitle: "사용자는 이메일로 로그인할 수 있다",
        acText: "시스템이 빠르게 응답해야 한다",
        refinement: "200ms 이내로 응답",
      });
      const res = await POST(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty("acceptanceCriteria");
      expect(body).toHaveProperty("testCases");
    });

    it("returns 400 when storyTitle is missing", async () => {
      const req = makeRequest({ mode: "regen-ac", acText: "some ac" });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });

  describe("mode: regen-story", () => {
    it("returns 200 with full story when storyTitle provided", async () => {
      mockCreate.mockResolvedValue({
        content: [{ type: "text", text: JSON.stringify({ story: validStories[0] }) }],
      });

      const req = makeRequest({
        mode: "regen-story",
        storyTitle: "수정된 스토리 제목",
      });
      const res = await POST(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty("story");
    });

    it("returns 400 when storyTitle is missing", async () => {
      const req = makeRequest({ mode: "regen-story" });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });

  describe("error handling", () => {
    it("returns 502 when Anthropic API throws", async () => {
      mockCreate.mockRejectedValue(new Error("API Error"));

      const req = makeRequest({ mode: "full", content: "Todo 앱" });
      const res = await POST(req);
      expect(res.status).toBe(502);
    });
  });
});
