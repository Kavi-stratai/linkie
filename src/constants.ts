// Replace with your actual Supabase URL and Anon Key
export const SUPABASE_URL = 'https://dioqxneumvjuckntfehk.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpb3F4bmV1bXZqdWNrbnRmZWhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQxNTA5MTgsImV4cCI6MjA3OTcyNjkxOH0.SSlvGJepyXJPxNI7w2Zz-5H69vcm_S3nomKjxkDU8lQ';

export const WEBHOOK_URL = 'https://n8n.srv1104513.hstgr.cloud/webhook/gemini';
export const SCHEDULE_WEBHOOK_URL = 'https://n8n.srv1104513.hstgr.cloud/webhook/gemini-schedule';

// NEW: Google Drive Client ID (You must create this in Google Cloud Console)
// 1. Go to console.cloud.google.com
// 2. Create Project -> Enable "Google Drive API"
// 3. Credentials -> Create OAuth Client ID -> Web Application
// 4. Add your domain (or localhost) to "Authorized JavaScript origins"
export const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';


export const SYSTEM_PROMPTS = {
  RESEARCH: `You are an expert content strategist. Research the latest trends, viral discussions, and competitor insights related to the user's topic. 
  Focus on LinkedIn-specific trends. Return the insights in a clear, bulleted list format. 
  Use the Google Search tool to find real-time information.`,

  OUTLINE: `Based on the provided trend research and topic, create a world-class, high-converting LinkedIn post outline.
  
  STRICT FORMATTING RULES:
  - Return PLAIN TEXT with Markdown.
  - Do NOT return JSON.
  - Do NOT use markdown code blocks.
  - Use BOLD headers (e.g., **Hook**) to clearly separate sections.
  - Use a Numbered List for the Body section.
  - Add double line breaks between sections for maximum readability.

  REQUIRED OUTPUT STRUCTURE:

  **Theme**
  [One sentence concept summary]

  **Hook**
  "[Strong, short scroll-stopping line]"

  **Premise**
  [Core idea or argument in 1-2 sentences]

  **Body**
  1. **Problem:** [The pain point]
  2. **Shift:** [The new way/insight]
  3. **Mechanic:** [How it works]
  4. **Example:** [Concrete proof]
  5. **Outcome:** [The result]

  **CTA**
  "[Short punchy closing line]"`,

  DRAFT: `You are a world-class LinkedIn ghostwriter. Write a viral LinkedIn post based on the Outline and the User's POV.
  
  Guidelines:
  - Conversational, authentic tone.
  - Short, punchy lines for readability (mobile-first).
  - Use line breaks effectively.
  - No generic corporate fluff.
  - Intepret the User's POV deeply into the narrative.
  - Add relevant emojis but don't overdo it.
  - Include 3-5 relevant hashtags at the bottom.`,

  REWRITE: `Rewrite the previous LinkedIn post based on the user's feedback.
  Keep the core message but adjust tone, length, or style as requested.
  Ensure it remains high-quality and formatted for LinkedIn.`
};