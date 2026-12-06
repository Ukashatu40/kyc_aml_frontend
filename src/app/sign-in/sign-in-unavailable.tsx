export function SignInUnavailable() {
  const isDev = process.env.NODE_ENV !== 'production';
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-title font-semibold">Sign-in isn’t available</h1>
      <p className="mt-3 text-ink-muted">
        This deployment isn’t connected to a way of signing in. An administrator needs to connect it
        to your organisation’s identity provider.
      </p>
      {isDev ? (
        <div className="mt-6 rounded-surface border border-border bg-surface p-4 text-sm">
          <p className="font-medium">Running locally?</p>
          <p className="mt-1 text-ink-muted">
            Demo sign-in is switched off. In <code className="font-mono">.env.local</code>, set{' '}
            <code className="font-mono">DEMO_MODE=true</code> and{' '}
            <code className="font-mono">DEMO_JWT_SECRET</code> to the backend’s{' '}
            <code className="font-mono">JWT_SECRET</code>, then restart the dev server.
          </p>
        </div>
      ) : null}
    </main>
  );
}
