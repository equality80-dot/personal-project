"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { InlineEdit } from "@/components/spec-forge/inline-edit";
import type { UserStory, AcceptanceCriteria } from "@/types/spec-forge";
import { TriangleAlertIcon } from "lucide-react";

interface StoryCardProps {
  story: UserStory;
  onRegenAmbiguousAC: (storyId: string, acId: string, refinement: string) => void;
  onEditTitle: (storyId: string, newTitle: string) => void;
  onEditAC: (storyId: string, acId: string, newText: string) => void;
}

interface AcItemProps {
  ac: AcceptanceCriteria;
  storyId: string;
  onRegenAmbiguousAC: (storyId: string, acId: string, refinement: string) => void;
  onEditAC: (storyId: string, acId: string, newText: string) => void;
}

function AcItem({ ac, storyId, onRegenAmbiguousAC, onEditAC }: AcItemProps) {
  const [refinement, setRefinement] = useState("");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <span className="shrink-0 text-xs font-mono text-muted-foreground mt-0.5">{ac.id}</span>
        <div className="flex-1">
          <InlineEdit
            value={ac.text}
            onSave={(newText) => onEditAC(storyId, ac.id, newText)}
            className="text-sm"
          />
        </div>
        {ac.isAmbiguous && (
          <Badge variant="destructive" className="shrink-0">
            <TriangleAlertIcon data-icon="inline-start" />
            모호
          </Badge>
        )}
      </div>
      {ac.isAmbiguous && (
        <div className="ml-10 flex flex-col gap-2">
          <Textarea
            placeholder="보완 설명을 입력하세요. 예: 응답 시간 200ms 이내"
            rows={2}
            value={refinement}
            onChange={(e) => setRefinement(e.target.value)}
            className="text-sm"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => onRegenAmbiguousAC(storyId, ac.id, refinement)}
          >
            이 항목 재생성
          </Button>
        </div>
      )}
    </div>
  );
}

export function StoryCard({ story, onRegenAmbiguousAC, onEditTitle, onEditAC }: StoryCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono text-muted-foreground">{story.id}</span>
        <h2 className="text-base font-semibold">
          <InlineEdit
            value={story.title}
            onSave={(newTitle) => onEditTitle(story.id, newTitle)}
          />
        </h2>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">인수 기준</h3>
        <div className="flex flex-col gap-2">
          {story.acceptanceCriteria.map((ac) => (
            <AcItem
              key={ac.id}
              ac={ac}
              storyId={story.id}
              onRegenAmbiguousAC={onRegenAmbiguousAC}
              onEditAC={onEditAC}
            />
          ))}
        </div>
      </div>

      <details>
        <summary className="cursor-pointer text-sm font-medium text-muted-foreground select-none">
          테스트 케이스 ({story.testCases.length})
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left py-1.5 pr-3 font-medium text-muted-foreground whitespace-nowrap">ID</th>
                <th className="text-left py-1.5 pr-3 font-medium text-muted-foreground">제목</th>
                <th className="text-left py-1.5 pr-3 font-medium text-muted-foreground">전제조건</th>
                <th className="text-left py-1.5 pr-3 font-medium text-muted-foreground">단계</th>
                <th className="text-left py-1.5 font-medium text-muted-foreground">예상 결과</th>
              </tr>
            </thead>
            <tbody>
              {story.testCases.map((tc) => (
                <tr key={tc.id} className="border-b last:border-0">
                  <td className="py-1.5 pr-3 font-mono text-xs text-muted-foreground whitespace-nowrap">{tc.id}</td>
                  <td className="py-1.5 pr-3">{tc.title}</td>
                  <td className="py-1.5 pr-3">{tc.precondition}</td>
                  <td className="py-1.5 pr-3 whitespace-pre-line">{tc.steps}</td>
                  <td className="py-1.5">{tc.expectedResult}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
