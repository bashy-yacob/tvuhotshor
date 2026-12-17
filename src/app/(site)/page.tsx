import { copy } from "@/lib/copy";

// Temporary placeholder until the home page is built (build-plan 1.12).
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-3xl">{copy.placeholder.title}</h1>
      <p>{copy.placeholder.body}</p>
    </main>
  );
}
