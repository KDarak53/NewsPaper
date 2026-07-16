"use client";
import { useState, useMemo } from "react";
import ArticleCard from "@/components/ArticleCard";

// Retained static list for legacy purposes, but dynamic counts are derived from data
const ALL_FUNCTIONS = [
  "Finance",
  "Operations",
  "Marketing",
  "HR",
  "Product Management",
  "Analytics",
  "Consulting",
];

export default function ReportClient({ reportId, upload, articles }: { reportId: string | number; upload: any; articles: any[] }) {
  const [selectedFilter, setSelectedFilter] = useState<string>("All");
  const [selectedSector, setSelectedSector] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"score" | "page">("score");

  // Compute how many articles belong to each function
  const functionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    articles.forEach((a) => {
      const funcs = JSON.parse(a.functions) as string[];
      funcs.forEach((f) => {
        counts[f] = (counts[f] ?? 0) + 1;
      });
    });
    return counts;
  }, [articles]);

  // Compute sector counts
  const sectorCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    articles.forEach((a) => {
      const sec = a.sector;
      if (sec) {
        counts[sec] = (counts[sec] ?? 0) + 1;
      }
    });
    return counts;
  }, [articles]);

  const filteredArticles = articles.filter((article) => {
    const funcs = JSON.parse(article.functions) as string[];
    // Function filter
    const functionMatch =
      selectedFilter === "All"
        ? true
        : selectedFilter === "Cross-functional"
        ? funcs.length > 1 && !funcs.includes("Not business-relevant")
        : funcs.includes(selectedFilter);
    // Sector filter
    const sectorMatch = selectedSector === "All" ? true : article.sector === selectedSector;
    return functionMatch && sectorMatch;
  });

  const sortedArticles = [...filteredArticles].sort((a, b) => {
    if (sortBy === "score") {
      return b.relevanceScore - a.relevanceScore;
    }
    return a.page - b.page;
  });

  return (
    <div className="max-w-6xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Intelligence Report</h1>
          <p className="text-gray-500">Source: {upload.filename}</p>
          <p className="text-sm text-gray-400">Processed: {new Date(upload.createdAt).toLocaleString()}</p>
        </div>
        <div className="mt-4 md:mt-0 flex gap-4">
          <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors text-sm">
            Export PDF
          </button>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="mb-8">
        {/* Function Filters */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <h3 className="font-semibold text-gray-700">Filter by Function:</h3>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-1"
            >
              <option value="score">Relevance Score</option>
              <option value="page">Page Order</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedFilter("All")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              selectedFilter === "All" ? "bg-blue-600 text-white" : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
            }`}
          >
            All ({articles.length})
          </button>
          <button
            onClick={() => setSelectedFilter("Cross-functional")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              selectedFilter === "Cross-functional" ? "bg-purple-600 text-white" : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
            }`}
          >
            Cross-functional
          </button>
          {ALL_FUNCTIONS.filter((fn) => functionCounts[fn] > 0).map((fn) => (
            <button
              key={fn}
              onClick={() => setSelectedFilter(fn)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedFilter === fn ? "bg-blue-600 text-white" : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              {fn} ({functionCounts[fn] || 0})
            </button>
          ))}
        </div>

        {/* Sector Filter */}
        <div className="mt-4 flex items-center gap-2">
          <span className="text-gray-500">Sector:</span>
          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-1"
          >
            <option value="All">All</option>
            {Object.entries(sectorCounts).map(([sec, cnt]) => (
              <option key={sec} value={sec}>
                {sec} ({cnt})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Articles Grid */}
      {sortedArticles.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200 border-dashed">
          <p className="text-gray-500">No articles match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {sortedArticles.map((article) => (
            <ArticleCard key={article.id} article={article} reportId={reportId} />
          ))}
        </div>
      )}
    </div>
  );
}
