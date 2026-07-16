import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

// ── Types ──────────────────────────────────────────────────────────────────────

interface SwotData {
  strengths:     string[];
  weaknesses:    string[];
  opportunities: string[];
  threats:       string[];
}

// ── SWOT grid sub-components ───────────────────────────────────────────────────

function SwotQuadrant({
  title,
  bullets,
  colorClass,
  borderClass,
  dotClass,
}: {
  title: string;
  bullets: string[];
  colorClass: string;
  borderClass: string;
  dotClass: string;
}) {
  return (
    <div className={`p-4 rounded-lg border ${borderClass} ${colorClass}`}>
      <h3 className="text-sm font-bold uppercase tracking-wide mb-3 opacity-80">{title}</h3>
      <ul className="space-y-1.5">
        {bullets.map((b, i) => (
          <li key={i} className="flex items-start gap-2 text-sm leading-snug">
            <span className={`mt-1.5 shrink-0 w-1.5 h-1.5 rounded-full ${dotClass}`} />
            {b}
          </li>
        ))}
        {bullets.length === 0 && (
          <li className="text-sm opacity-50 italic">—</li>
        )}
      </ul>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default async function ArticleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ reportId: string; articleId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { reportId, articleId } = await params;
  const resolvedSearch = await searchParams;

  const article = await prisma.article.findUnique({
    where: { id: articleId },
  });

  if (!article) notFound();

  // Parse JSON fields
  const functions: string[] = (() => {
    try { return JSON.parse(article.functions ?? "[]") as string[]; }
    catch { return []; }
  })();

  const swot: SwotData | null = (() => {
    try { return article.swot ? (JSON.parse(article.swot) as SwotData) : null; }
    catch { return null; }
  })();

  const strategicRead: string[] = (() => {
    try { return article.strategicRead ? (JSON.parse(article.strategicRead) as string[]) : []; }
    catch { return []; }
  })();

  // Preserve filters in back link
  const cleanParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(resolvedSearch)) {
    if (typeof v === "string") cleanParams[k] = v;
    else if (Array.isArray(v) && v.length > 0) cleanParams[k] = v[0];
  }
  const queryString = new URLSearchParams(cleanParams).toString();
  const backHref = queryString ? `/report/${reportId}?${queryString}` : `/report/${reportId}`;

  const hasSwot = swot !== null && (
    swot.strengths.length > 0 ||
    swot.weaknesses.length > 0 ||
    swot.opportunities.length > 0 ||
    swot.threats.length > 0
  );

  return (
    <main className="min-h-screen bg-gray-50 p-6 md:p-10 flex flex-col items-center">
      <div className="max-w-4xl w-full">

        {/* Back link */}
        <div className="mb-6">
          <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline font-medium">
            ← Back to report
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">

          {/* Header */}
          <div className="flex justify-between items-start mb-4 gap-4">
            <h1 className="text-2xl font-bold text-gray-900 leading-snug">
              {article.headline}
            </h1>
            <div className="flex flex-col items-end shrink-0">
              <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-sm font-semibold bg-blue-100 text-blue-800">
                {article.relevanceScore}/5
              </span>
              <span className="text-xs text-gray-400 mt-1">Page {article.page}</span>
            </div>
          </div>

          {/* Tags */}
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-5 mb-6">
            {functions.map((fn) => (
              <span key={fn} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                {fn}
              </span>
            ))}
            {article.sector && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 ml-auto">
                {article.sector}
              </span>
            )}
          </div>

          {/* Section 1: Detailed Summary */}
          <section className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-3">Detailed Summary</h2>
            <p className="text-gray-700 leading-relaxed">{article.summary}</p>
          </section>

          {/* Section 2: Business Impact */}
          <section className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-3">Business Impact</h2>
            <p className="text-gray-700 leading-relaxed">{article.mbaRelevance}</p>
          </section>

          {/* Section 3: SWOT Analysis & Strategic Thinking */}
          <section>
            <h2 className="text-lg font-bold text-gray-900 mb-4">SWOT Analysis &amp; Strategic Thinking</h2>

            {hasSwot ? (
              <>
                {/* 2×2 SWOT Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  <SwotQuadrant
                    title="Strengths"
                    bullets={swot!.strengths}
                    colorClass="bg-emerald-50 text-emerald-900"
                    borderClass="border-emerald-200"
                    dotClass="bg-emerald-500"
                  />
                  <SwotQuadrant
                    title="Weaknesses"
                    bullets={swot!.weaknesses}
                    colorClass="bg-red-50 text-red-900"
                    borderClass="border-red-200"
                    dotClass="bg-red-500"
                  />
                  <SwotQuadrant
                    title="Opportunities"
                    bullets={swot!.opportunities}
                    colorClass="bg-blue-50 text-blue-900"
                    borderClass="border-blue-200"
                    dotClass="bg-blue-500"
                  />
                  <SwotQuadrant
                    title="Threats"
                    bullets={swot!.threats}
                    colorClass="bg-amber-50 text-amber-900"
                    borderClass="border-amber-200"
                    dotClass="bg-amber-500"
                  />
                </div>

                {/* Strategic Read */}
                {strategicRead.length > 0 && (
                  <div className="bg-gray-900 text-white rounded-xl p-5">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400 mb-3">
                      The Strategic Read
                    </h3>
                    <ul className="space-y-3">
                      {strategicRead.map((point, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm leading-relaxed">
                          <span className="mt-1 shrink-0 w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold">
                            {i + 1}
                          </span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              /* Old articles without SWOT data */
              <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-8 text-center">
                <p className="text-gray-500 font-medium">Re-upload to regenerate this section</p>
                <p className="text-sm text-gray-400 mt-1">
                  SWOT analysis is available for articles processed after the schema update.
                </p>
              </div>
            )}
          </section>

        </div>
      </div>
    </main>
  );
}
