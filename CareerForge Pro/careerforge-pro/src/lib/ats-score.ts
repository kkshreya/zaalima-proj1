import type { Resume } from "@/lib/resume";

export type Keyword = {
  term: string;
  weight: "critical" | "important" | "nice-to-have";
  category: "technical" | "soft" | "domain";
};

export type AtsScoreResult = {
  totalScore: number;
  breakdown: {
    keywords: { score: number; max: number; label: string };
    sections: { score: number; max: number; label: string };
    actionVerbs: { score: number; max: number; label: string };
    quantified: { score: number; max: number; label: string };
  };
  matchedKeywords: string[];
  missingKeywords: string[];
  recommendations: string[];
};

function normalizeTerm(term: string) {
  return term.trim().toLowerCase();
}

function resumeToText(resume: Resume) {
  const parts: string[] = [];

  parts.push(
    resume.personal.name,
    resume.personal.email,
    resume.personal.phone,
    resume.personal.location,
    resume.personal.linkedin,
    resume.personal.portfolio,
  );

  parts.push(resume.summary);

  for (const e of resume.experience) {
    parts.push(e.company, e.title, e.startDate, e.endDate);
    parts.push(...e.bullets);
  }

  for (const ed of resume.education) {
    parts.push(ed.institution, ed.degree, ed.field, ed.graduationYear, ed.gpa ?? "");
  }

  for (const s of resume.skills) {
    parts.push(s.category);
    parts.push(...s.items);
  }

  for (const p of resume.projects) {
    parts.push(p.name, p.description, p.url ?? "");
    parts.push(...p.techStack);
  }

  for (const c of resume.certifications) {
    parts.push(c.name, c.issuer, c.date);
  }

  return parts
    .filter((x) => typeof x === "string" && x.trim().length > 0)
    .join("\n")
    .toLowerCase();
}

function countMissingExperienceBullets(resume: Resume) {
  let missing = 0;
  for (const e of resume.experience) {
    for (const b of e.bullets) {
      if (b.trim().length === 0) missing += 1;
    }
  }
  return missing;
}

function weightPoints(weight: Keyword["weight"]) {
  switch (weight) {
    case "critical":
      return 3;
    case "important":
      return 1.5;
    case "nice-to-have":
      return 0.5;
  }
}

export function calculateAtsScore(resume: Resume, jobDescription: string): AtsScoreResult {
  const resumeText = resumeToText(resume);
  const jdText = jobDescription.toLowerCase();

  if (!resumeText?.trim() || !jdText?.trim()) {
    return {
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
    };
  }

  const resumeLower = resumeText.toLowerCase();

  // SCORE 1: Keyword Match (40 points)
  const stopWords = new Set(['the','a','an','and','or','but','in','on','at','to','for',
    'of','with','by','from','is','are','was','were','be','been','have','has','had',
    'do','does','did','will','would','could','should','may','might','that','this',
    'these','those','it','its','we','our','you','your','they','their']);

  const extractKeywords = (text: string) => {
    return text.toLowerCase()
      .replace(/[^a-z0-9\s\+\#\.]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w));
  };

  const jdKeywords = [...new Set(extractKeywords(jdText))];
  const matchedKeywords = jdKeywords.filter(kw => resumeLower.includes(kw));
  const missingKeywords = jdKeywords.filter(kw => !resumeLower.includes(kw))
    .filter(kw => kw.length > 3)
    .slice(0, 15);

  const keywordScore = Math.min(40, Math.round((matchedKeywords.length / Math.max(jdKeywords.length, 1)) * 40));

  // SCORE 2: Section Completeness (25 points)
  const sections = [
    { name: 'Summary/Objective', patterns: ['summary', 'objective', 'profile', 'about'], points: 6 },
    { name: 'Work Experience', patterns: ['experience', 'employment', 'work history', 'career'], points: 7 },
    { name: 'Skills', patterns: ['skills', 'technologies', 'expertise', 'competencies'], points: 6 },
    { name: 'Education', patterns: ['education', 'degree', 'university', 'college', 'bachelor', 'master'], points: 6 },
  ];

  let sectionScore = 0;
  const presentSections: string[] = [];
  const missingSections: string[] = [];

  sections.forEach(section => {
    const found = section.patterns.some(p => resumeLower.includes(p));
    if (found) { sectionScore += section.points; presentSections.push(section.name); }
    else missingSections.push(section.name);
  });

  // SCORE 3: Action Verbs (20 points)
  const actionVerbs = ['led','built','designed','developed','created','managed','delivered',
    'increased','reduced','improved','launched','implemented','architected','optimized',
    'scaled','automated','collaborated','mentored','shipped','drove','owned','executed',
    'achieved','established','streamlined','negotiated','analyzed','coordinated'];

  const foundVerbs = actionVerbs.filter(v => resumeLower.includes(v));
  const actionVerbScore = Math.min(20, Math.round((foundVerbs.length / 8) * 20));

  // SCORE 4: Quantified Achievements (15 points)
  const quantifiedPattern = /\d+%|\$\d+|\d+x|\d+\+?\s*(users|customers|clients|employees|team|projects|years|months)/gi;
  const quantifiedMatches = (resumeText.match(quantifiedPattern) || []).length;
  const quantifiedScore = Math.min(15, quantifiedMatches * 3);

  const totalScore = keywordScore + sectionScore + actionVerbScore + quantifiedScore;

  // Generate recommendations
  const recommendations: string[] = [];
  if (keywordScore < 25) recommendations.push(`Add these missing keywords from the JD: ${missingKeywords.slice(0,5).join(', ')}`);
  if (missingSections.length > 0) recommendations.push(`Add missing resume sections: ${missingSections.join(', ')}`);
  if (actionVerbScore < 12) recommendations.push('Start bullet points with strong action verbs like: Led, Built, Delivered, Increased, Reduced');
  if (quantifiedScore < 9) recommendations.push('Add numbers to your achievements (e.g. "Increased performance by 40%", "Managed team of 8")');
  if (totalScore < 50) recommendations.push('Tailor your resume specifically to this job description for a better match');

  return {
    totalScore,
    breakdown: {
      keywords: { score: keywordScore, max: 40, label: 'Keyword Match' },
      sections: { score: sectionScore, max: 25, label: 'Section Completeness' },
      actionVerbs: { score: actionVerbScore, max: 20, label: 'Action Verbs' },
      quantified: { score: quantifiedScore, max: 15, label: 'Quantified Achievements' },
    },
    matchedKeywords: matchedKeywords.slice(0, 20),
    missingKeywords: missingKeywords.slice(0, 15),
    recommendations,
  };
}

