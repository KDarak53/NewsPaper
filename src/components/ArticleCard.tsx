"use client";
import { Article } from "@prisma/client";
import { Briefcase, BookOpen } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface ArticleCardProps {
  article: Article;
  reportId: string | number;
}

export default function ArticleCard({ article, reportId }: ArticleCardProps) {
  // Preserve current filter query parameters when navigating
  const searchParams = useSearchParams();
  const query = searchParams?.toString();

  let functions: string[] = [];
  try {
    functions = JSON.parse(article.functions ?? "[]") as string[];
  } catch {}

  const href = `/report/${reportId}/article/${article.id}${query ? `?${query}` : ""}`;

  return (
    <Link href={href} className="block">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-xl font-bold text-gray-900 leading-tight">{article.headline}</h2>
            <div className="flex flex-col items-end">
              <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                Score: {article.relevanceScore}/5
              </span>
              <span className="text-xs text-gray-600 mt-1">Page {article.page}</span>
            </div>
          </div>
          <p className="text-gray-600 mb-6 text-base leading-relaxed">{article.summary}</p>
          <div className="flex flex-wrap items-center gap-2 mt-auto border-t border-gray-100 pt-4">
            {functions.map((func) => (
              <span
                key={func}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200"
              >
                {func}
              </span>
            ))}
            {article.sector && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200 ml-auto">
                Sector: {article.sector}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
