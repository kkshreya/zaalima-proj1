import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  DEFAULT_RESUME,
  type Resume,
  type ResumeCertification,
  type ResumeEducation,
  type ResumeExperience,
  type ResumeProject,
  type ResumeSkillGroup,
} from "@/lib/resume";
import { calculateAtsScore, type AtsScoreResult, type Keyword } from "@/lib/ats-score";

type ResumeSection =
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications";

type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePath(path: string): Array<string | number> {
  return path
    .replaceAll("[", ".")
    .replaceAll("]", "")
    .split(".")
    .filter(Boolean)
    .map((seg) => {
      const n = Number(seg);
      return Number.isInteger(n) && String(n) === seg ? n : seg;
    });
}

function setAtPath<T extends object>(obj: T, path: string, value: unknown): T {
  const segments = parsePath(path);
  if (segments.length === 0) return obj;

  const next = structuredClone(obj) as unknown;
  let cur: JsonObject | unknown[] = isJsonObject(next) ? next : Array.isArray(next) ? next : {};

  for (let i = 0; i < segments.length - 1; i++) {
    const key = segments[i]!;
    const nextKey = segments[i + 1]!;

    const childInit: JsonObject | unknown[] =
      typeof nextKey === "number" ? [] : {};

    if (typeof key === "number") {
      if (!Array.isArray(cur)) return obj;
      const existing = cur[key];
      if (existing === undefined || existing === null) cur[key] = childInit;
      const child = cur[key];
      cur = isJsonObject(child) ? child : Array.isArray(child) ? child : childInit;
    } else {
      if (!isJsonObject(cur)) return obj;
      const existing = cur[key];
      if (existing === undefined || existing === null) cur[key] = childInit;
      const child = cur[key];
      cur = isJsonObject(child) ? child : Array.isArray(child) ? child : childInit;
    }
  }

  const last = segments[segments.length - 1]!;
  if (typeof last === "number") {
    if (!Array.isArray(cur)) return obj;
    cur[last] = value;
  } else {
    if (!isJsonObject(cur)) return obj;
    cur[last] = value;
  }

  return next as T;
}

function defaultItemFor(section: ResumeSection):
  | ResumeExperience
  | ResumeEducation
  | ResumeSkillGroup
  | ResumeProject
  | ResumeCertification {
  switch (section) {
    case "experience":
      return {
        company: "",
        title: "",
        startDate: "",
        endDate: "",
        current: false,
        bullets: [""],
      };
    case "education":
      return {
        institution: "",
        degree: "",
        field: "",
        graduationYear: "",
        gpa: "",
      };
    case "skills":
      return { category: "Core", items: [""] };
    case "projects":
      return { name: "", description: "", url: "", techStack: [""] };
    case "certifications":
      return { name: "", issuer: "", date: "" };
  }
}

export type ResumeStoreState = {
  resume: Resume;
  atsScore: number; // 0-100
  ats: AtsScoreResult;
  jobDescription: string;
  keywords: Keyword[];
  jdAnalysis: {
    requiredYears: number;
    seniorityLevel: string;
    topSkills: string[];
    responsibilities: string[];
    cultureSignals: string[];
  };
  coverLetter: {
    tone: "formal" | "conversational" | "confident";
    content: string;
  };
  selectedTemplate: "classic" | "modern" | "minimal";
};

export type ResumeStoreActions = {
  updateField: (path: string, value: unknown) => void;
  addItem: (section: ResumeSection) => void;
  removeItem: (section: ResumeSection, index: number) => void;
  setJD: (jd: string) => void;
  setKeywords: (keywords: Keyword[]) => void;
  setJdAnalysis: (analysis: ResumeStoreState["jdAnalysis"]) => void;
  setAtsScore: (score: number) => void;
  setCoverLetterTone: (
    tone: ResumeStoreState["coverLetter"]["tone"],
  ) => void;
  setCoverLetterContent: (content: string) => void;
  setSelectedTemplate: (t: ResumeStoreState["selectedTemplate"]) => void;
};

function recomputeAts(state: Pick<ResumeStoreState, "resume" | "jobDescription">): AtsScoreResult {
  return calculateAtsScore(state.resume, state.jobDescription);
}

export const useResumeStore = create<ResumeStoreState & ResumeStoreActions>()(
  persist(
    (set, get) => ({
      resume: DEFAULT_RESUME,
      atsScore: 0,
      ats: {
        totalScore: 0,
        breakdown: {
          keywords: { score: 0, max: 40, label: 'Keyword Match' },
          sections: { score: 0, max: 25, label: 'Section Completeness' },
          actionVerbs: { score: 0, max: 20, label: 'Action Verbs' },
          quantified: { score: 0, max: 15, label: 'Quantified Achievements' },
        },
        matchedKeywords: [],
        missingKeywords: [],
        recommendations: [],
      },
      jobDescription: "",
      keywords: [],
      jdAnalysis: {
        requiredYears: 0,
        seniorityLevel: "",
        topSkills: [],
        responsibilities: [],
        cultureSignals: [],
      },
      coverLetter: { tone: "confident", content: "" },
      selectedTemplate: "classic",

      updateField: (path, value) => {
        const resume = setAtPath(get().resume, path, value);
        const ats = recomputeAts({ resume, jobDescription: get().jobDescription });
        set({ resume, ats, atsScore: ats.totalScore });
      },

      addItem: (section) => {
        const resume = structuredClone(get().resume);
        (resume[section] as unknown[]).push(defaultItemFor(section));
        const ats = recomputeAts({ resume, jobDescription: get().jobDescription });
        set({ resume, ats, atsScore: ats.totalScore });
      },

      removeItem: (section, index) => {
        const resume = structuredClone(get().resume);
        const arr = resume[section] as unknown[];
        if (index < 0 || index >= arr.length) return;
        arr.splice(index, 1);
        const ats = recomputeAts({ resume, jobDescription: get().jobDescription });
        set({ resume, ats, atsScore: ats.totalScore });
      },

      setJD: (jd) => {
        const ats = recomputeAts({ resume: get().resume, jobDescription: jd });
        set({ jobDescription: jd, ats, atsScore: ats.totalScore });
      },

      setKeywords: (keywords) => {
        set({ keywords });
      },

      setJdAnalysis: (analysis) => set({ jdAnalysis: analysis }),

      setAtsScore: (score) => {
        const clamped = Math.max(0, Math.min(100, Math.round(score)));
        set((s) => ({ atsScore: clamped, ats: { ...s.ats, totalScore: clamped } }));
      },

      setCoverLetterTone: (tone) =>
        set((s) => ({ coverLetter: { ...s.coverLetter, tone } })),

      setCoverLetterContent: (content) =>
        set((s) => ({ coverLetter: { ...s.coverLetter, content } })),

      setSelectedTemplate: (t) => set({ selectedTemplate: t }),
    }),
    {
      name: "careerforge-pro-resume-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        resume: state.resume,
        atsScore: state.atsScore,
        ats: state.ats,
        jobDescription: state.jobDescription,
        keywords: state.keywords,
        jdAnalysis: state.jdAnalysis,
        coverLetter: state.coverLetter,
        selectedTemplate: state.selectedTemplate,
      }),
    },
  ),
);

