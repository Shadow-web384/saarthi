import Link from 'next/link';

export default function NotFound() {
  return (
    <main style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#f8fafc' }}>
      <div style={{ maxWidth: 460, background: 'white', border: '1px solid #e2e8f0', borderRadius: 20, padding: 28, boxShadow: '0 16px 40px rgba(15,23,42,0.08)' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', color: '#0e7490' }}>SAARTHI</div>
        <h1 style={{ margin: '8px 0 0', fontSize: 24, color: '#0f172a' }}>Page not found</h1>
        <p style={{ margin: '10px 0 0', color: '#64748b', fontSize: 14, lineHeight: 1.5 }}>
          That address is not part of Saarthi. Head back to sign in.
        </p>
        <Link href="/" style={{ display: 'inline-block', marginTop: 16, background: '#0e7490', color: 'white', textDecoration: 'none', borderRadius: 10, padding: '10px 16px', fontWeight: 700, fontSize: 14 }}>
          Back to sign in
        </Link>
      </div>
    </main>
  );
}
