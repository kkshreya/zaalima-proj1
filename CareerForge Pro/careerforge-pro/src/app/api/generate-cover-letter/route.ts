import { GoogleGenerativeAI } from "@google/generative-ai"
import { NextResponse } from "next/server"

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!)

export async function POST(req: Request) {
  try {
    const { resume, jobDescription, tone = "confident" } = await req.json()

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })

    const prompt = `Write a professional cover letter based on this resume and job description.

Tone: ${tone}
Rules:
- Write exactly 3 paragraphs
- Never start with "I am writing to apply"
- Use keywords from the job description naturally
- Include a strong opening hook
- End with a clear call to action
- Maximum 280 words

Resume:
Name: ${resume?.personal?.name ?? "Candidate"}
Skills: ${JSON.stringify(resume?.skills ?? [])}
Experience: ${JSON.stringify(resume?.experience ?? [])}

Job Description:
${jobDescription}

Write only the cover letter text, no subject line, no date, no address.`

    const result = await model.generateContent(prompt)
    const text = result.response.text()

    return NextResponse.json({ coverLetter: text })
  } catch (error) {
    console.error("Cover letter error:", error)
    return NextResponse.json({ error: "Failed to generate cover letter" }, { status: 500 })
  }
}

