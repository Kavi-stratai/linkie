import { GoogleGenerativeAI } from "@google/generative-ai";
import { SYSTEM_PROMPTS } from "../constants";

//
// INIT GEMINI CLIENT
//
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

// MODELS
const flash = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
const flashImage = genAI.getGenerativeModel({ model: "gemini-2.0-flash-image" });
const pro = genAI.getGenerativeModel({ model: "gemini-2.0-pro" });


//
// --- 1️⃣ TREND RESEARCH ---
//
export const researchTrends = async (topic: string) => {
  try {
    const prompt = `
Research trends for: ${topic}
${SYSTEM_PROMPTS.RESEARCH}
`;

    const result = await flash.generateContent(prompt);
    const text = (await result.response.text()) || "Unable to perform trend research.";

    // New Gemini API → grounding metadata not available for free tier
    return { text, sources: [] };
  } catch (error) {
    console.error("Gemini API Error (Research):", error);
    return { text: "Error performing research. Please try again later.", sources: [] };
  }
};


//
// --- 2️⃣ OUTLINE GENERATION ---
//
export const generateOutline = async (topic: string, trendData: string) => {
  try {
    const prompt = `
Topic: ${topic}

Trend Research:
${trendData}

${SYSTEM_PROMPTS.OUTLINE}
`;

    const result = await flash.generateContent(prompt);
    return (await result.response.text()) || "Could not generate outline.";
  } catch (error) {
    console.error("Gemini API Error (Outline):", error);
    return "Error generating outline.";
  }
};


//
// --- 3️⃣ DRAFT CREATION ---
//
export const generateDraft = async (topic: string, outline: string, pov: string, styleExamples?: string[]) => {
  try {
    const styleBlock =
      styleExamples && styleExamples.length > 0
        ? `\n\nSTYLE REFERENCES:\n${styleExamples.join("\n\n")}`
        : "";

    const prompt = `
Write a LinkedIn post.

Topic: ${topic}

Outline:
${outline}

User POV:
${pov}

${SYSTEM_PROMPTS.DRAFT}

${styleBlock}
`;

    const result = await pro.generateContent(prompt);
    return (await result.response.text()) || "Could not generate draft.";
  } catch (error) {
    console.error("Gemini API Error (Draft):", error);
    return "Error generating draft.";
  }
};


//
// --- 4️⃣ REVISION SYSTEM ---
//
export const reviseDraft = async (currentPost: string, feedback: string, historyContext: string) => {
  try {
    const prompt = `
Revise this LinkedIn post based on feedback.

Original Post:
${currentPost}

Feedback:
${feedback}

Context:
${historyContext}

${SYSTEM_PROMPTS.REWRITE}
`;

    const result = await flash.generateContent(prompt);
    return (await result.response.text()) || "Could not revise draft.";
  } catch (error) {
    console.error("Gemini API Error (Revise):", error);
    return "Error revising draft.";
  }
};


//
// --- 5️⃣ IMAGE GENERATION ---
//
export const generatePostImage = async (topic: string, context: string) => {
  try {
    const prompt = `
Create a professional viral-looking LinkedIn-style image.

Topic: ${topic}
Context: ${context.substring(0, 300)}

Style: Minimalist, Corporate, Modern, High Contrast, Digital Art.
`;

    const result = await flashImage.generateContent(prompt);
    const parts = result.response.candidates?.[0]?.content?.parts || [];

    for (const part of parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    return null;
  } catch (error) {
    console.error("Gemini API Error (Image):", error);
    return null;
  }
};
