import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import * as fs from "fs";

// Initialize the Gemini client
const ai = new GoogleGenAI({});

// ── Schema ───────────────────────────────────────────────────────────────────

const SwotSchema = z.object({
  strengths:     z.array(z.string()).default([]),
  weaknesses:    z.array(z.string()).default([]),
  opportunities: z.array(z.string()).default([]),
  threats:       z.array(z.string()).default([]),
});

export const ArticleSchema = z.object({
  headline:        z.string(),
  page:            z.number().optional().default(1),
  summary:         z.string().optional().default(""),
  full_text_excerpt: z.string().optional().default(""),
  functions: z
    .union([z.array(z.string()), z.string().transform((s) => [s])])
    .default([]),
  mba_relevance:   z.string().optional().default(""),
  relevance_score: z.number().min(1).max(5),
  sector:          z.string().optional(),
  swot:            SwotSchema.optional(),
  strategic_read:  z.array(z.string()).optional().default([]),
});

export const ReportSchema = z.object({
  articles: z.array(ArticleSchema),
});

export type SwotData      = z.infer<typeof SwotSchema>;
export type ArticleData   = z.infer<typeof ArticleSchema>;
export type ReportData    = z.infer<typeof ReportSchema>;

// ── System Prompt ─────────────────────────────────────────────────────────────

const SYSTEM_INSTRUCTION = `
You are a business school analyst extracting and analysing articles from a newspaper PDF.

## Output format
Return a single JSON object: { "articles": [ ...one object per article... ] }

Each article object must have these exact keys:
- headline          (string, never empty)
- page              (integer, the page the article appears on)
- summary           (string, 3–5 sentences, factual news-brief style — what happened, who, numbers)
- full_text_excerpt (string, verbatim key passage from the article, 2–4 sentences)
- functions         (string array — choose from ONLY: Finance, Operations, Marketing, HR, Product Management, Analytics, Consulting, Not business-relevant)
- mba_relevance     (string, 2–3 sentences, analyst voice — see voice rules below)
- relevance_score   (integer 1–5, actual business relevance, never 0)
- sector            (string, e.g. "FMCG", "Banking", "Telecom" — or null if not applicable)
- swot              (object — see structure below)
- strategic_read    (string array — see voice rules below)

## swot object structure (required for relevance_score >= 2)
{
  "strengths":     ["1–3 bullets specific to the named company or sector"],
  "weaknesses":    ["1–3 bullets specific to the named company or sector"],
  "opportunities": ["1–3 bullets specific to the named company or sector"],
  "threats":       ["1–3 bullets specific to the named company or sector"]
}
All four keys are required. Each bullet must be specific to this article — no generic filler.

## strategic_read (2–4 bullets)
Each bullet must:
- Connect a specific SWOT point to a specific action or prediction
- Name the company or sector explicitly
- Follow the pattern: "Because [Strength/Threat/etc.], [Company] should/will [action] — competitors without [X] should instead [Y]."

## VOICE RULES — strictly enforced
NEVER use: "this article", "the article", "this piece", "the passage", "this story",
           "highlights", "demonstrates", "illustrates", "shows how", "the article states".

Write as if asserting business reality directly:

WRONG: "This article highlights a classic strategic shift from growth-at-all-costs to unit economics."
RIGHT: "BigBasket is pivoting from growth-at-all-costs to unit economics — a signal that quick-commerce investors are done subsidising market share."

WRONG: "The article demonstrates how companies use M&A to enter new markets."
RIGHT: "Tata's acquisition of Air India is a bet that brand ownership beats code-sharing in premium travel."

- summary: factual, news-brief style. State what happened. No opinion. No "the article says."
- mba_relevance: analyst voice. Assert the business implication. Second/third-person about the company, never about "the article."
- strategic_read: sharp, opinionated, each bullet ties one SWOT point to one decision/prediction.
- functions: only tag if there is a real, explainable implication for that function — not just because the word appears.
`;

// ── Main function ──────────────────────────────────────────────────────────────

export async function processNewspaperPdf(
  filePath: string,
  mimeType: string = "application/pdf"
): Promise<ReportData> {
  const fileUpload = await ai.files.upload({
    file: filePath,
  });

  try {
    let result: ReportData | undefined;
    let retries = 2;

    while (retries >= 0) {
      try {
        let response;
        let attempt = 0;
        const maxAttempts = 5;

        while (attempt < maxAttempts) {
          try {
            response = await ai.models.generateContent({
              model: "gemini-3.5-flash",
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      fileData: {
                        fileUri: fileUpload.uri,
                        mimeType: fileUpload.mimeType,
                      },
                    },
                    {
                      text: `Extract and analyse every article from this newspaper.

For each article return: headline, page, summary (3–5 sentence news-brief), full_text_excerpt (verbatim key passage), functions (string array), mba_relevance (analyst voice, 2–3 sentences), relevance_score (1–5), sector, swot (object with strengths/weaknesses/opportunities/threats arrays), strategic_read (2–4 bullets each connecting a SWOT point to a specific action).

CRITICAL: Do NOT use phrases like "this article", "the article", "this piece", "highlights", "demonstrates", or "illustrates" anywhere in summary, mba_relevance, or strategic_read. State business reality directly.`,
                    },
                  ],
                },
              ],
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                responseMimeType: "application/json",
                temperature: 0.3,
              },
            });

            console.log("Raw Gemini response:", response?.text?.slice(0, 500));
            break;
          } catch (err: any) {
            if (err?.error?.code === 429 && attempt < maxAttempts - 1) {
              const delay = Math.pow(2, attempt) * 1000;
              console.warn(`Rate limited, retrying in ${delay}ms (attempt ${attempt + 1})`);
              await new Promise((r) => setTimeout(r, delay));
              attempt++;
              continue;
            }
            throw err;
          }
        }

        const textResponse = response?.text || "{}";
        const parsedJson = JSON.parse(textResponse);
        result = ReportSchema.parse(parsedJson);

        // Verify no banned phrases crept in
        const banned = ["this article", "the article", "this piece", "highlights", "demonstrates", "illustrates"];
        for (const article of result.articles) {
          const fields = [article.summary, article.mba_relevance, ...(article.strategic_read ?? [])].join(" ").toLowerCase();
          const found = banned.filter((p) => fields.includes(p));
          if (found.length > 0) {
            console.warn(`⚠ Banned phrases found in article "${article.headline}": ${found.join(", ")} — retrying`);
            throw new Error(`Banned phrases found: ${found.join(", ")}`);
          }
        }

        break; // All good
      } catch (err: any) {
        retries--;
        console.warn("Generation or validation failed. Retries left:", retries, err.message);
        if (retries < 0) {
          throw new Error("Failed to generate a valid report matching the schema: " + err.message);
        }
      }
    }

    return result as ReportData;
  } finally {
    try {
      await ai.files.delete({ name: fileUpload.name ?? "" });
    } catch (e) {
      console.error("Failed to delete file from Gemini API:", e);
    }
  }
}
