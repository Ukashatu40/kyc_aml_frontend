import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-title font-semibold">We couldn’t find that page</h1>
      <p className="mt-3 text-ink-muted">
        The address may be wrong, or the record may no longer exist.
      </p>
      <p className="mt-6">
        <Link href="/" className="underline underline-offset-4">
          Go to the home page
        </Link>
      </p>
    </main>
  );
}
