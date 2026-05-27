import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center">
      <h1 className="text-5xl font-bold mb-4">404</h1>
      <p className="text-zinc-500 mb-8">
        This page doesn&apos;t exist. The link may have expired or been entered
        incorrectly.
      </p>
      <Link
        href="/"
        className="inline-block rounded-lg bg-foreground text-background px-6 py-3 text-sm font-semibold hover:opacity-90 transition-opacity"
      >
        Back to home
      </Link>
    </div>
  );
}
