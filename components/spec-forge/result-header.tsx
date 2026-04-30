"use client";

import { Button } from "@/components/ui/button";
import { serializeToMarkdown } from "@/lib/spec-forge-markdown";
import type { UserStory } from "@/types/spec-forge";
import { DownloadIcon, RotateCcwIcon } from "lucide-react";

interface ResultHeaderProps {
  stories: UserStory[];
  onReset: () => void;
}

export function ResultHeader({ stories, onReset }: ResultHeaderProps) {
  function handleDownload() {
    const md = serializeToMarkdown(stories);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "srs.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        {stories.length}개의 User Story
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={handleDownload}>
          <DownloadIcon data-icon="inline-start" />
          .md 다운로드
        </Button>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcwIcon data-icon="inline-start" />
          새로 시작
        </Button>
      </div>
    </div>
  );
}
