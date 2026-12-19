'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="solo"><h1>Something went wrong</h1><p>Your images never left this device. Try again.</p><button onClick={reset}>Reload Stitch</button></main>
  );
}
