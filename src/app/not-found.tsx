import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <h1 className="font-display text-4xl font-bold tracking-tight">
        This page doesn&apos;t exist
      </h1>
      <Link
        href="/"
        className="rounded-xl bg-mint px-5 py-2.5 font-semibold text-ink transition-colors hover:bg-fog"
      >
        Go to the home page
      </Link>
    </main>
  );
}
