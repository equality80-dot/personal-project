"use client";

import { useState } from "react";
import type { GenerateResponse } from "@/types/spec-forge";

type Tab = "text" | "url";

interface SrsGeneratorState {
  textInput: string;
  urlInput: string;
  urlAdditionalText: string;
  activeTab: Tab;
  isGenerating: boolean;
  error: string | null;
  result: GenerateResponse | null;
}

interface SrsGeneratorActions {
  setTextInput: (v: string) => void;
  setUrlInput: (v: string) => void;
  setUrlAdditionalText: (v: string) => void;
  setActiveTab: (tab: Tab) => void;
  generate: () => Promise<void>;
  reset: () => void;
  updateResult: (result: GenerateResponse) => void;
}

export function useSrsGenerator(): SrsGeneratorState & SrsGeneratorActions {
  const [textInput, setTextInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [urlAdditionalText, setUrlAdditionalText] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("text");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);

  async function generate() {
    setError(null);

    if (activeTab === "text") {
      if (!textInput.trim()) {
        setError("프로젝트 설명을 입력해주세요.");
        return;
      }

      setIsGenerating(true);
      try {
        const res = await fetch("/api/spec-forge/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "full", content: textInput }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? "SRS 생성에 실패했습니다.");
        }

        const data: GenerateResponse = await res.json();
        setResult(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
        setResult(null);
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    if (activeTab === "url") {
      if (!urlInput.trim()) {
        setError("URL을 입력해주세요.");
        return;
      }

      setIsGenerating(true);
      try {
        const fetchRes = await fetch("/api/spec-forge/fetch-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: urlInput }),
        });

        if (!fetchRes.ok) {
          const data = await fetchRes.json();
          throw new Error(data.error ?? "URL에 접근할 수 없습니다.");
        }

        const { text } = await fetchRes.json();
        const combined = urlAdditionalText.trim()
          ? `${text}\n\n추가 설명:\n${urlAdditionalText}`
          : text;

        const genRes = await fetch("/api/spec-forge/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "full", content: combined }),
        });

        if (!genRes.ok) {
          const data = await genRes.json();
          throw new Error(data.error ?? "SRS 생성에 실패했습니다.");
        }

        const data: GenerateResponse = await genRes.json();
        setResult(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
        setResult(null);
      } finally {
        setIsGenerating(false);
      }
    }
  }

  function reset() {
    setTextInput("");
    setUrlInput("");
    setUrlAdditionalText("");
    setActiveTab("text");
    setIsGenerating(false);
    setError(null);
    setResult(null);
  }

  function updateResult(newResult: GenerateResponse) {
    setResult(newResult);
  }

  return {
    textInput,
    urlInput,
    urlAdditionalText,
    activeTab,
    isGenerating,
    error,
    result,
    setTextInput,
    setUrlInput,
    setUrlAdditionalText,
    setActiveTab,
    generate,
    reset,
    updateResult,
  };
}
