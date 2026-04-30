import type { UserStory } from "@/types/spec-forge";

function escapeMd(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function serializeToMarkdown(stories: UserStory[]): string {
  const sections = stories.map((story) => {
    const header = `## ${story.id}: ${story.title}`;

    const acLines = story.acceptanceCriteria
      .map((ac) => {
        const ambiguityMark = ac.isAmbiguous ? " ⚠️" : "";
        return `- **${ac.id}**: ${ac.text}${ambiguityMark}`;
      })
      .join("\n");

    const acSection = `### 인수 기준\n\n${acLines}`;

    const tcHeader = `| ID | 제목 | 전제조건 | 단계 | 예상 결과 |`;
    const tcSep = `| --- | --- | --- | --- | --- |`;
    const tcRows = story.testCases
      .map(
        (tc) =>
          `| ${tc.id} | ${escapeMd(tc.title)} | ${escapeMd(tc.precondition)} | ${escapeMd(tc.steps)} | ${escapeMd(tc.expectedResult)} |`
      )
      .join("\n");
    const tcSection = `### 테스트 케이스\n\n${tcHeader}\n${tcSep}\n${tcRows}`;

    return [header, acSection, tcSection].join("\n\n");
  });

  return `# SRS — Spec Forge\n\n${sections.join("\n\n---\n\n")}`;
}
