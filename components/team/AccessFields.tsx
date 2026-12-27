'use client';
import { Input } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { useState } from 'react';
import { label } from '../ds/tokens';

export const MIN_PASSWORD = 8;
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Senha aleatória de 10 caracteres, sem letras que se confundem (l, I, O, 0, 1). */
export const generatePassword = () => { const a = new Uint32Array(10); crypto.getRandomValues(a); return Array.from(a, (n) => ALPHABET[n % ALPHABET.length]).join(''); };

/** Senha provisória criada por quem cadastra: a pessoa entra com ela uma vez e cria a sua. Fica só no estado do formulário (nunca vai para o rascunho). */
export function AccessFields({ email, password, onPassword, error, id }: { email: string; password: string; onPassword: (v: string) => void; error?: boolean; id: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(`E-mail: ${email}\nSenha provisória: ${password}`); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* sem permissão: a senha continua visível */ } };
  return (
    <>
      <label htmlFor={id} style={label()}>SENHA PROVISÓRIA</label>
      <div style={{ display: 'flex', gap: 'var(--sp-8)' }}>
        <Input id={id} type="text" autoComplete="off" spellCheck={false} aria-label="Senha provisória" placeholder={`Pelo menos ${MIN_PASSWORD} caracteres`} value={password} onChange={(e) => onPassword(e.target.value)} style={{ flex: '1 1 auto', fontFamily: "'JetBrains Mono', monospace" }} />
        <Button variant="dark" onClick={() => onPassword(generatePassword())}>Gerar</Button>
      </div>
      {error && <span role="alert" style={{ fontSize: 'var(--fs-14)', fontWeight: 600 }}>A senha precisa ter pelo menos {MIN_PASSWORD} caracteres.</span>}
      <span style={{ fontSize: 'var(--fs-13)' }}>Copie agora: depois de salvar, ela não aparece mais. No primeiro acesso, a pessoa cria a própria senha.</span>
      <Button variant="outline" size="sm" onClick={copy} disabled={!password || !email} style={{ alignSelf: 'flex-start', opacity: !password || !email ? 0.5 : 1 }}>{copied ? 'Copiado ✓' : 'Copiar e-mail e senha'}</Button>
    </>
  );
}
