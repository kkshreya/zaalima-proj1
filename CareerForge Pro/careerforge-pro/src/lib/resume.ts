import { z } from "zod";

export const ResumeSchema = z.object({
  personal: z.object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().trim().email("Valid email is required"),
    phone: z.string().trim().min(1, "Phone is required"),
    location: z.string().trim().min(1, "Location is required"),
    linkedin: z.string().trim().min(1, "LinkedIn is required"),
    portfolio: z.string().trim().min(1, "Portfolio is required"),
  }),
  summary: z.string().trim().default(""),
  experience: z
    .array(
      z.object({
        company: z.string().trim().min(1, "Company is required"),
        title: z.string().trim().min(1, "Title is required"),
        startDate: z.string().trim().min(1, "Start date is required"),
        endDate: z.string().trim().default(""),
        current: z.boolean().default(false),
        bullets: z.array(z.string().trim()).default([]),
      }),
    )
    .default([]),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1, "Institution is required"),
        degree: z.string().trim().min(1, "Degree is required"),
        field: z.string().trim().min(1, "Field is required"),
        graduationYear: z.string().trim().min(1, "Graduation year is required"),
        gpa: z.string().trim().optional(),
      }),
    )
    .default([]),
  skills: z
    .array(
      z.object({
        category: z.string().trim().min(1, "Category is required"),
        items: z.array(z.string().trim()).default([]),
      }),
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Project name is required"),
        description: z.string().trim().min(1, "Description is required"),
        url: z.string().trim().url("Valid URL required").optional(),
        techStack: z.array(z.string().trim()).default([]),
      }),
    )
    .default([]),
  certifications: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Certification name is required"),
        issuer: z.string().trim().min(1, "Issuer is required"),
        date: z.string().trim().min(1, "Date is required"),
      }),
    )
    .default([]),
});

export type Resume = z.infer<typeof ResumeSchema>;
export type ResumePersonal = Resume["personal"];
export type ResumeExperience = Resume["experience"][number];
export type ResumeEducation = Resume["education"][number];
export type ResumeSkillGroup = Resume["skills"][number];
export type ResumeProject = Resume["projects"][number];
export type ResumeCertification = Resume["certifications"][number];

export const DEFAULT_RESUME: Resume = {
  personal: {
    name: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    portfolio: "",
  },
  summary: "",
  experience: [
    {
      company: "",
      title: "",
      startDate: "",
      endDate: "",
      current: true,
      bullets: [""],
    },
  ],
  education: [
    {
      institution: "",
      degree: "",
      field: "",
      graduationYear: "",
      gpa: "",
    },
  ],
  skills: [
    {
      category: "Core",
      items: [""],
    },
  ],
  projects: [
    {
      name: "",
      description: "",
      url: "",
      techStack: [""],
    },
  ],
  certifications: [
    {
      name: "",
      issuer: "",
      date: "",
    },
  ],
};

