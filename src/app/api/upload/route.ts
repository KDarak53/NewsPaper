import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { processNewspaperPdf } from "@/lib/gemini";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Create temp directory if it doesn't exist
    const tmpDir = join(process.cwd(), "tmp");
    if (!existsSync(tmpDir)) {
      await mkdir(tmpDir);
    }

    const upload = await prisma.upload.create({
      data: {
        filename: file.name,
      },
    });

    const filePath = join(tmpDir, `${upload.id}.pdf`);
    await writeFile(filePath, buffer);

    // Process with Gemini
    const report = await processNewspaperPdf(filePath);

    // Save articles to database
    for (const articleData of report.articles) {
      await prisma.article.create({
        data: {
          headline:       articleData.headline,
          page:           articleData.page,
          summary:        articleData.summary,
          fullTextExcerpt: articleData.full_text_excerpt,
          mbaRelevance:   articleData.mba_relevance,
          relevanceScore: articleData.relevance_score,
          sector:         articleData.sector,
          functions:      JSON.stringify(articleData.functions),
          swot:           articleData.swot ? JSON.stringify(articleData.swot) : null,
          strategicRead:  articleData.strategic_read?.length
            ? JSON.stringify(articleData.strategic_read)
            : null,
          uploadId:       upload.id,
        },
      });
    }

    return NextResponse.json({ success: true, uploadId: upload.id });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Upload failed" }, { status: 500 });
  }
}
