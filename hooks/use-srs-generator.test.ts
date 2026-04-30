import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSrsGenerator } from "./use-srs-generator";

const mockFetch = vi.hoisted(() => vi.fn());
vi.stubGlobal("fetch", mockFetch);

const sampleStories = [
  {
    id: "US-1",
    title: "사용자는 할 일을 추가할 수 있다",
    acceptanceCriteria: [
      { id: "AC-1-1", text: "제목 입력 후 저장 시 목록에 나타난다", isAmbiguous: false },
      { id: "AC-1-2", text: "시스템이 빠르게 반응해야 한다", isAmbiguous: true },
    ],
    testCases: [
      {
        id: "TC-001",
        title: "할 일 추가 성공",
        precondition: "앱이 실행 중이다",
        steps: "1. 제목 입력\n2. 저장 클릭",
        expectedResult: "목록에 항목이 추가된다",
      },
    ],
  },
];

describe("useSrsGenerator", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("initial state is correct", () => {
    const { result } = renderHook(() => useSrsGenerator());
    expect(result.current.textInput).toBe("");
    expect(result.current.urlInput).toBe("");
    expect(result.current.urlAdditionalText).toBe("");
    expect(result.current.activeTab).toBe("text");
    expect(result.current.isGenerating).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.result).toBeNull();
  });

  describe("generate() with text tab", () => {
    it("sets isGenerating while in-flight and populates result on success", async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ stories: sampleStories }),
      });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setTextInput("Todo 앱을 만들고 싶습니다");
      });

      let generatePromise: Promise<void>;
      act(() => {
        generatePromise = result.current.generate();
      });

      expect(result.current.isGenerating).toBe(true);

      await act(async () => {
        await generatePromise;
      });

      expect(result.current.isGenerating).toBe(false);
      expect(result.current.result).toEqual({ stories: sampleStories });
      expect(result.current.error).toBeNull();
    });

    it("returns 400-style error when content is empty", async () => {
      const { result } = renderHook(() => useSrsGenerator());

      await act(async () => {
        await result.current.generate();
      });

      expect(result.current.error).toBeTruthy();
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("sets error when API returns non-ok", async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        json: async () => ({ error: "Upstream error" }),
      });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setTextInput("Todo 앱");
      });

      await act(async () => {
        await result.current.generate();
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.result).toBeNull();
    });
  });

  describe("generate() with url tab", () => {
    it("calls fetch-url then generate in sequence", async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ text: "Page content from URL" }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stories: sampleStories }),
        });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setActiveTab("url");
        result.current.setUrlInput("https://example.com");
      });

      await act(async () => {
        await result.current.generate();
      });

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch.mock.calls[0][0]).toContain("fetch-url");
      expect(mockFetch.mock.calls[1][0]).toContain("generate");
      expect(result.current.result).toEqual({ stories: sampleStories });
    });

    it("sets error when URL is empty", async () => {
      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setActiveTab("url");
      });

      await act(async () => {
        await result.current.generate();
      });

      expect(result.current.error).toBeTruthy();
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("sets error when fetch-url fails", async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        json: async () => ({ error: "Cannot access URL" }),
      });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setActiveTab("url");
        result.current.setUrlInput("https://inaccessible.example.com");
      });

      await act(async () => {
        await result.current.generate();
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.result).toBeNull();
    });
  });

  describe("reset()", () => {
    it("clears all state back to initial", async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ stories: sampleStories }),
      });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setTextInput("Todo 앱");
      });
      await act(async () => {
        await result.current.generate();
      });

      act(() => {
        result.current.reset();
      });

      expect(result.current.textInput).toBe("");
      expect(result.current.urlInput).toBe("");
      expect(result.current.result).toBeNull();
      expect(result.current.error).toBeNull();
    });
  });

  describe("regenAmbiguousAC()", () => {
    it("updates only the targeted AC and its TCs in state", async () => {
      const updatedAC = { id: "AC-1-2", text: "응답 시간이 200ms 이하이다", isAmbiguous: false };
      const updatedTCs = [
        {
          id: "TC-002",
          title: "응답 시간 검증",
          precondition: "네트워크 정상",
          steps: "요청 전송",
          expectedResult: "200ms 이내",
        },
      ];

      // First, set up a result
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stories: sampleStories }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ acceptanceCriteria: updatedAC, testCases: updatedTCs }),
        });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setTextInput("Todo 앱");
      });
      await act(async () => {
        await result.current.generate();
      });

      // Now regen the ambiguous AC
      await act(async () => {
        await result.current.regenAmbiguousAC("US-1", "AC-1-2", "200ms 이내로");
      });

      const story = result.current.result?.stories.find((s) => s.id === "US-1");
      const regenAC = story?.acceptanceCriteria.find((a) => a.id === "AC-1-2");
      expect(regenAC?.text).toBe("응답 시간이 200ms 이하이다");
      expect(regenAC?.isAmbiguous).toBe(false);

      // Non-targeted AC should be unchanged
      const otherAC = story?.acceptanceCriteria.find((a) => a.id === "AC-1-1");
      expect(otherAC?.text).toBe("제목 입력 후 저장 시 목록에 나타난다");
    });
  });

  describe("editStoryTitle()", () => {
    it("updates the targeted story title in state", async () => {
      const updatedStory = {
        id: "US-1",
        title: "수정된 스토리 제목",
        acceptanceCriteria: [{ id: "AC-1-1", text: "새로운 AC", isAmbiguous: false }],
        testCases: [
          {
            id: "TC-010",
            title: "새 테스트",
            precondition: "조건",
            steps: "단계",
            expectedResult: "결과",
          },
        ],
      };

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stories: sampleStories }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ story: updatedStory }),
        });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setTextInput("Todo 앱");
      });
      await act(async () => {
        await result.current.generate();
      });

      await act(async () => {
        await result.current.editStoryTitle("US-1", "수정된 스토리 제목");
      });

      const story = result.current.result?.stories.find((s) => s.id === "US-1");
      expect(story?.title).toBe("수정된 스토리 제목");
    });
  });

  describe("editAC()", () => {
    it("updates the targeted AC text in state", async () => {
      const updatedAC = { id: "AC-1-1", text: "수정된 AC 텍스트", isAmbiguous: false };
      const updatedTCs = [
        {
          id: "TC-100",
          title: "수정된 TC",
          precondition: "조건",
          steps: "단계",
          expectedResult: "결과",
        },
      ];

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stories: sampleStories }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ acceptanceCriteria: updatedAC, testCases: updatedTCs }),
        });

      const { result } = renderHook(() => useSrsGenerator());
      act(() => {
        result.current.setTextInput("Todo 앱");
      });
      await act(async () => {
        await result.current.generate();
      });

      await act(async () => {
        await result.current.editAC("US-1", "AC-1-1", "수정된 AC 텍스트");
      });

      const story = result.current.result?.stories.find((s) => s.id === "US-1");
      const ac = story?.acceptanceCriteria.find((a) => a.id === "AC-1-1");
      expect(ac?.text).toBe("수정된 AC 텍스트");
    });
  });

  describe("tab state preservation", () => {
    it("switching tabs preserves input content", () => {
      const { result } = renderHook(() => useSrsGenerator());

      act(() => {
        result.current.setTextInput("Some project description");
        result.current.setActiveTab("url");
        result.current.setUrlInput("https://example.com");
        result.current.setActiveTab("text");
      });

      expect(result.current.textInput).toBe("Some project description");
      expect(result.current.urlInput).toBe("https://example.com");
    });
  });
});
