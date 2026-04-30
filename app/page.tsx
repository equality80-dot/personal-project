import { SrsGeneratorClient } from "@/components/spec-forge/srs-generator-client";

export default function Page() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Spec Forge</h1>
        <p className="text-sm text-muted-foreground">
          프로젝트 설명을 입력하면 User Story, Acceptance Criteria, Test Case를 자동으로 생성합니다.
        </p>
      </div>
      <SrsGeneratorClient />
    </main>
  );
}
