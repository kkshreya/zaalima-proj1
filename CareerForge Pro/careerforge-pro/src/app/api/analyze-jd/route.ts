import { GoogleGenerativeAI } from "@google/generative-ai"
import { NextResponse } from "next/server"

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || "")

export async function POST(req: Request) {
  try {
    const { jobDescription } = await req.json()

    if (!jobDescription || typeof jobDescription !== "string") {
      return NextResponse.json({ error: "Job description required" }, { status: 400 })
    }

    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      console.error("GOOGLE_GENERATIVE_AI_API_KEY not set")
      return NextResponse.json({ error: "API key not configured" }, { status: 500 })
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })

    const prompt = `Analyze this job description and extract structured information. Return ONLY a valid JSON object with no markdown, no backticks, no explanation.

Extract:
1. Keywords with weights (critical, important, nice-to-have) and categories (technical, soft, domain)
2. Required years of experience
3. Seniority level
4. Top technical skills
5. Role responsibilities
6. Company culture signals

Format:
{
  "keywords": [
    { "term": "React", "weight": "critical", "category": "technical" },
    { "term": "Leadership", "weight": "important", "category": "soft" }
  ],
  "requiredYears": 3,
  "seniorityLevel": "Senior",
  "topSkills": ["React", "Node.js", "TypeScript"],
  "responsibilities": ["Lead development team", "Build scalable applications"],
  "cultureSignals": ["Collaborative environment", "Fast-paced"]
}

Job Description:
${jobDescription}`

    const result = await model.generateContent(prompt)
    const text = result.response.text().trim()
    
    // Clean up the response - remove markdown code blocks if present
    let clean = text
    if (clean.startsWith("```")) {
      clean = clean.replace(/```json|```/g, "").trim()
    }

    // Parse JSON with fallback
    let parsed
    try {
      parsed = JSON.parse(clean)
    } catch (parseError) {
      console.error("JSON parse error:", parseError)
      console.error("Cleaned text:", clean)
      // Return a fallback response if parsing fails
      return NextResponse.json({
        keywords: [],
        requiredYears: 0,
        seniorityLevel: "Unknown",
        topSkills: [],
        responsibilities: [],
        cultureSignals: [],
        error: "Failed to parse AI response"
      }, { status: 200 })
    }

    // Validate the response structure
    if (!parsed.keywords || !Array.isArray(parsed.keywords)) {
      parsed.keywords = []
    }

    return NextResponse.json(parsed)
  } catch (error) {
    console.error("JD analysis error:", error)
    return NextResponse.json({ 
      error: "Failed to analyze JD",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 })
  }
}

