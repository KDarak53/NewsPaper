import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ReportClient from "@/components/ReportClient";

export default async function ReportPage({
  params,
}: {
  params: { reportId: string };
}) {
  const { reportId } = await params;

  const upload = await prisma.upload.findUnique({
    where: { id: reportId },
    include: { articles: true },
  });

  if (!upload) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-gray-50 p-8 flex flex-col items-center">
      <ReportClient reportId={reportId} upload={upload} articles={upload.articles} />
    </main>
  );
}
