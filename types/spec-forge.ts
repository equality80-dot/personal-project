export interface AcceptanceCriteria {
  id: string;
  text: string;
  isAmbiguous: boolean;
}

export interface TestCase {
  id: string;
  title: string;
  precondition: string;
  steps: string;
  expectedResult: string;
}

export interface UserStory {
  id: string;
  title: string;
  acceptanceCriteria: AcceptanceCriteria[];
  testCases: TestCase[];
}

export interface GenerateRequest {
  mode: "full" | "regen-ac" | "regen-story";
  content?: string;
  storyTitle?: string;
  acText?: string;
  refinement?: string;
  existingTcIds?: string[];
}

export interface GenerateResponse {
  stories: UserStory[];
}
