import { ArticleSchema, ReportSchema } from "../gemini";

describe("Gemini Schema Validation", () => {
  it("should validate a correct article JSON", () => {
    const validJson = {
      headline: "Tech Giants Announce AI Partnership",
      page: 1,
      summary: "Major tech companies have formed a consortium to develop open AI standards.",
      full_text_excerpt: "In a landmark move, the industry leaders...",
      functions: ["Analytics", "Product Management"],
      mba_relevance: "Demonstrates the importance of strategic alliances in emerging tech markets. Framework: Porter's Five Forces (Bargaining power of suppliers).",
      relevance_score: 5,
      sector: "Tech"
    };

    const result = ArticleSchema.safeParse(validJson);
    expect(result.success).toBe(true);
  });

  it("should reject an article with an invalid function tag", () => {
    const invalidJson = {
      headline: "Local Sports Team Wins Championship",
      page: 12,
      summary: "The team won in overtime.",
      full_text_excerpt: "It was a thrilling match...",
      functions: ["Sports", "Entertainment"], // Invalid tags
      mba_relevance: "None",
      relevance_score: 1,
      sector: "Sports"
    };

    const result = ArticleSchema.safeParse(invalidJson);
    expect(result.success).toBe(false);
  });

  it("should allow 'Not business-relevant' as a function tag", () => {
    const validJson = {
      headline: "Local Sports Team Wins Championship",
      page: 12,
      summary: "The team won in overtime.",
      full_text_excerpt: "It was a thrilling match...",
      functions: ["Not business-relevant"],
      mba_relevance: "N/A",
      relevance_score: 1
    };

    const result = ArticleSchema.safeParse(validJson);
    expect(result.success).toBe(true);
  });

  it("should validate a full report JSON", () => {
    const reportJson = {
      articles: [
        {
          headline: "Fed raises rates again",
          summary: "Interest rates increased by 0.25%.",
          full_text_excerpt: "The federal reserve...",
          functions: ["Finance"],
          mba_relevance: "Impacts cost of capital and DCF valuations.",
          relevance_score: 4
        }
      ]
    };

    const result = ReportSchema.safeParse(reportJson);
    expect(result.success).toBe(true);
    if (result.success) {
      // Check defaults applied by Zod
      expect(result.data.articles[0].page).toBe(1);
    }
  });
});
