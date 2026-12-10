import { Button } from "@/components/ui/button";

// Placeholder home page: proves Next.js, Tailwind and shadcn/ui are wired up.
// The animated intro replaces this.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-background px-4 text-center text-foreground">
      <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
        Portfolio
      </p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
        Arij Ben Hammadi
      </h1>
      <Button variant="outline">Setup check</Button>
    </main>
  );
}
