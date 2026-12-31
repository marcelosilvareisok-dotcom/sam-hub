'use client';
import { useState } from 'react';

// Campo de senha com olhinho 👁️ para mostrar/ocultar e conferir se digitou certo.
export default function PasswordInput({ name, placeholder, autoComplete, required = true, minLength = 6 }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <input
        name={name}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoCapitalize="none"
      />
      <button
        type="button"
        className="password-eye"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        title={visible ? 'Ocultar senha' : 'Mostrar senha'}
      >
        {visible ? '🙈' : '👁️'}
      </button>
    </div>
  );
}
