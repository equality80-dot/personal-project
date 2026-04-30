"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldError } from "@/components/ui/field";
import { Loader2Icon } from "lucide-react";

interface InputPanelProps {
  textInput: string;
  urlInput: string;
  urlAdditionalText: string;
  activeTab: "text" | "url";
  isGenerating: boolean;
  error: string | null;
  onTextInputChange: (value: string) => void;
  onUrlInputChange: (value: string) => void;
  onUrlAdditionalTextChange: (value: string) => void;
  onTabChange: (tab: "text" | "url") => void;
  onGenerate: () => Promise<void>;
}

export function InputPanel({
  textInput,
  urlInput,
  urlAdditionalText,
  activeTab,
  isGenerating,
  error,
  onTextInputChange,
  onUrlInputChange,
  onUrlAdditionalTextChange,
  onTabChange,
  onGenerate,
}: InputPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <Tabs value={activeTab} onValueChange={(v) => onTabChange(v as "text" | "url")}>
        <TabsList>
          <TabsTrigger value="text">텍스트</TabsTrigger>
          <TabsTrigger value="url">URL</TabsTrigger>
        </TabsList>

        <TabsContent value="text">
          <FieldGroup>
            <Field data-invalid={!!error && activeTab === "text"}>
              <Textarea
                placeholder="프로젝트를 설명해주세요. 예: 사용자가 할 일을 관리할 수 있는 모바일 앱을 만들고 싶습니다."
                rows={8}
                value={textInput}
                onChange={(e) => onTextInputChange(e.target.value)}
                disabled={isGenerating}
                aria-invalid={!!error && activeTab === "text"}
              />
              {error && activeTab === "text" && <FieldError>{error}</FieldError>}
            </Field>
          </FieldGroup>
        </TabsContent>

        <TabsContent value="url">
          <FieldGroup>
            <Field data-invalid={!!error && activeTab === "url"}>
              <Input
                type="url"
                placeholder="https://example.com/project-overview"
                value={urlInput}
                onChange={(e) => onUrlInputChange(e.target.value)}
                disabled={isGenerating}
                aria-invalid={!!error && activeTab === "url"}
              />
              {error && activeTab === "url" && <FieldError>{error}</FieldError>}
            </Field>
            <Field>
              <Textarea
                placeholder="URL 내용에 추가할 설명이 있으면 입력하세요. (선택)"
                rows={4}
                value={urlAdditionalText}
                onChange={(e) => onUrlAdditionalTextChange(e.target.value)}
                disabled={isGenerating}
              />
            </Field>
          </FieldGroup>
        </TabsContent>
      </Tabs>

      <Button onClick={onGenerate} disabled={isGenerating} className="w-full">
        {isGenerating ? (
          <>
            <Loader2Icon data-icon="inline-start" className="animate-spin" />
            생성 중...
          </>
        ) : (
          "SRS 생성"
        )}
      </Button>
    </div>
  );
}
