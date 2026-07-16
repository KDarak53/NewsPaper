import UploadDropzone from "@/components/UploadDropzone";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 p-8 flex flex-col items-center">
      <div className="max-w-4xl w-full">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight mb-4">
            MBA Daily Briefing
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Upload today's newspaper and get a 10-minute intelligence report tailored for business students.
            We extract the news, classify it by function, and tell you why it matters.
          </p>
        </header>

        <UploadDropzone />
      </div>
    </main>
  );
}
