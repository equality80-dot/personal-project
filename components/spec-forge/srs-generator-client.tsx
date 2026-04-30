"use client";

import { useSrsGenerator } from "@/hooks/use-srs-generator";
import { InputPanel } from "@/components/spec-forge/input-panel";
import { StoryCard } from "@/components/spec-forge/story-card";
import { ResultHeader } from "@/components/spec-forge/result-header";
import { Skeleton } from "@/components/ui/skeleton";

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/3 animate-[progress_1.5s_ease-in-out_infinite] rounded-full bg-primary" />
      </div>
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

export function SrsGeneratorClient() {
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
    <div className="flex flex-col gap-8">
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
    </div>
  );
}
