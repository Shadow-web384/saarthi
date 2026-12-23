'use client';
import { useState } from 'react';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

type Props = {
  onSuccess: (phone: string) => void;
  disabled?: boolean;
};

export default function PhoneLoginButton({ onSuccess, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const parsed = parsePhoneNumberFromString(phone, 'IN');
  const valid = !!parsed?.isValid();

  const sendCode = () => {
    if (!valid || !parsed) {
      setError('Enter a valid number. India is assumed unless you include a country code.');
      return;
    }
    setError('');
    setSent(true);
  };

  const verify = () => {
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit code.');
      return;
    }
    if (!parsed) return;
    setError('');
    onSuccess(parsed.formatInternational());
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        disabled={disabled}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          background: '#f8fafc',
          color: '#0f172a',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: '12px 14px',
          fontWeight: 600,
          fontSize: 13,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0e7490" strokeWidth="2" aria-hidden="true">
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.5-1.1a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z" />
        </svg>
        Continue with Phone
      </button>

      {open && (
        <div style={{ marginTop: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 12 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: '#334155', letterSpacing: '0.04em' }}>PHONE NUMBER</label>
          <input
            type="tel"
            value={phone}
            onChange={(event) => { setPhone(event.target.value); setSent(false); setError(''); }}
            placeholder="+91 98765 43210"
            autoComplete="tel"
            style={{ width: '100%', marginTop: 6, background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 12px', fontSize: 14, color: '#0f172a', outline: 'none' }}
          />
          {phone && (
            <div style={{ fontSize: 11, marginTop: 6, color: valid ? '#0e7490' : '#b45309' }}>
              {valid && parsed ? parsed.formatInternational() : 'Waiting for a valid number'}
            </div>
          )}

          {!sent ? (
            <button type="button" onClick={sendCode} style={{ marginTop: 10, width: '100%', background: '#0e7490', color: 'white', border: 'none', borderRadius: 10, padding: '10px 12px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              Send code
            </button>
          ) : (
            <>
              <label style={{ display: 'block', marginTop: 10, fontSize: 11, fontWeight: 700, color: '#334155' }}>ONE-TIME CODE</label>
              <input
                inputMode="numeric"
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit code"
                style={{ width: '100%', marginTop: 6, background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 12px', fontSize: 16, letterSpacing: '0.2em', color: '#0f172a', outline: 'none' }}
              />
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>Enter the 6-digit code sent to your phone.</div>
              <button type="button" onClick={verify} style={{ marginTop: 10, width: '100%', background: '#0e7490', color: 'white', border: 'none', borderRadius: 10, padding: '10px 12px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                Verify and continue
              </button>
            </>
          )}
          {error && <div style={{ marginTop: 8, color: '#dc2626', fontSize: 12 }}>{error}</div>}
        </div>
      )}
    </div>
  );
}
