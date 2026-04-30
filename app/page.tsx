"use client";

import { useSrsGenerator } from "@/hooks/use-srs-generator";
import { InputPanel } from "@/components/spec-forge/input-panel";
import { StoryCard } from "@/components/spec-forge/story-card";
import { ResultHeader } from "@/components/spec-forge/result-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Progress value={null as unknown as number} />
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-3 rounded-lg border p-4">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </div>
      ))}
    </div>
  );
}

export default function Page() {
  const {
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
    regenAmbiguousAC,
    editStoryTitle,
    editAC,
  } = useSrsGenerator();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Spec Forge</h1>
        <p className="text-sm text-muted-foreground">
          프로젝트 설명을 입력하면 User Story, Acceptance Criteria, Test Case를 자동으로 생성합니다.
        </p>
      </div>

      {!result && (
        <InputPanel
          textInput={textInput}
          urlInput={urlInput}
          urlAdditionalText={urlAdditionalText}
          activeTab={activeTab}
          isGenerating={isGenerating}
          error={error}
          onTextInputChange={setTextInput}
          onUrlInputChange={setUrlInput}
          onUrlAdditionalTextChange={setUrlAdditionalText}
          onTabChange={setActiveTab}
          onGenerate={generate}
        />
      )}

      {isGenerating && <LoadingSkeleton />}

      {result && !isGenerating && (
        <div className="flex flex-col gap-6">
          <ResultHeader stories={result.stories} onReset={reset} />
          {result.stories.map((story) => (
            <StoryCard
              key={story.id}
              story={story}
              onRegenAmbiguousAC={regenAmbiguousAC}
              onEditTitle={editStoryTitle}
              onEditAC={editAC}
            />
          ))}
        </div>
      )}
    </main>
  );
}
