"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface InlineEditProps {
  value: string;
  onSave: (newValue: string) => void;
  className?: string;
  multiline?: boolean;
}

export function InlineEdit({ value, onSave, className, multiline = false }: InlineEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [displayValue, setDisplayValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(value);
    setDisplayValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  function startEdit() {
    setDraft(value);
    setIsEditing(true);
  }

  function confirm() {
    onSave(draft);
    setDisplayValue(draft);
    setIsEditing(false);
  }

  function cancel() {
    setDraft(value);
    setIsEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !multiline) {
      e.preventDefault();
      confirm();
    } else if (e.key === "Escape") {
      cancel();
    }
  }

  if (!isEditing) {
    return (
      <span
        role="button"
        tabIndex={0}
        onClick={startEdit}
        onKeyDown={(e) => e.key === "Enter" && startEdit()}
        className={cn("cursor-pointer hover:underline hover:decoration-dashed", className)}
        aria-label={`편집: ${value}`}
      >
        {displayValue}
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <Input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        className={className}
      />
      <div className="flex gap-1">
        <Button size="sm" onClick={confirm}>
          확인
        </Button>
        <Button size="sm" variant="ghost" onClick={cancel}>
          취소
        </Button>
      </div>
    </div>
  );
}
