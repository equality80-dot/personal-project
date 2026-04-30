"use client";

import { Badge } from "@/components/ui/badge";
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
  void onRegenAmbiguousAC;
  void onEditAC;
  void storyId;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-2">
        <span className="shrink-0 text-xs font-mono text-muted-foreground mt-0.5">{ac.id}</span>
        <span className="text-sm flex-1">{ac.text}</span>
        {ac.isAmbiguous && (
          <Badge variant="destructive" className="shrink-0">
            <TriangleAlertIcon data-icon="inline-start" />
            모호
          </Badge>
        )}
      </div>
    </div>
  );
}

export function StoryCard({ story, onRegenAmbiguousAC, onEditTitle, onEditAC }: StoryCardProps) {
  void onEditTitle;

  return (
    <div className="flex flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <span className="text-xs font-mono text-muted-foreground">{story.id}</span>
        <h2 className="text-base font-semibold">{story.title}</h2>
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
