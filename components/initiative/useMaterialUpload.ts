'use client';
import { useState } from 'react';
import { mimeOf } from '@/lib/material';
import { isPicture, prepareImage } from './prepareFile';

type Failure = { error?: string; code?: string };
/** Partes de uma captura que ainda não foram. O envio para na que falhou, para as partes ficarem em ordem na mesa. */
type Rest = { kind: string; files: File[]; total: number; reason: string };
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

/** Envio de arquivos da carta: prepara a imagem para o Claude ler e manda um arquivo por vez. */
export function useMaterialUpload({ api, onStart, onFail, onNotice, refresh }: { api: string; onStart: () => void; onFail: (data: Failure, fallback: string) => void; onNotice: (text: string) => void; refresh: () => void }) {
  const [step, setStep] = useState<string | null>(null); // o que está acontecendo, para o botão
  const [rest, setRest] = useState<Rest | null>(null);

  /** Pede a URL, envia direto ao armazenamento e confirma. Devolve null quando deu certo. */
  const sendOne = async (kind: string, file: File): Promise<{ data: Failure; fallback: string } | null> => {
    let id: string | undefined;
    const undo = () => id && fetch(`/api/attachments/${id}`, { method: 'DELETE' }).catch(() => {}); // sem isto, tentar de novo poderia repetir a parte
    try {
      const mime = mimeOf(file.name, file.type || 'application/octet-stream');
      const res = await fetch(`${api}/attachments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, name: file.name, mime, size: file.size }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { data, fallback: 'Não deu para enviar. Tente de novo.' };
      id = data.attachment.id;
      const put = await fetch(data.uploadUrl, { method: 'PUT', headers: { 'content-type': mime }, body: file });
      if (!put.ok) { await undo(); return { data: {}, fallback: 'O envio falhou. Tente de novo.' }; }
      const ok = await fetch(`/api/attachments/${id}`, { method: 'PATCH' });
      if (!ok.ok) { const why = await ok.json().catch(() => ({})); await undo(); return { data: why, fallback: 'O envio não foi confirmado.' }; }
      return null;
    } catch { await undo(); return { data: {}, fallback: 'Sem conexão. Tente de novo.' }; }
  };

  const sendAll = async (kind: string, files: File[], total: number, done: string | null) => {
    for (const [i, file] of files.entries()) {
      setStep(total > 1 ? `Enviando ${total - files.length + i + 1} de ${total}…` : 'Enviando…');
      const failed = await sendOne(kind, file);
      if (!failed) continue;
      const { data, fallback } = failed;
      if (total > 1) setRest({ kind, files: files.slice(i), total, reason: data.code === 'CLOSED' ? '' : data.error ?? fallback });
      if (total === 1 || data.code === 'CLOSED') onFail(data, fallback);
      if (i > 0) refresh();
      return;
    }
    if (total > 1) setRest(null);
    if (done) onNotice(done);
    refresh();
  };

  const upload = async (kind: string, file: File) => {
    onStart();
    let files = [file], done: string | null = null;
    if (isPicture(file)) {
      setStep('Preparando a imagem…');
      const p = await prepareImage(file);
      files = p.files;
      if (p.how === 'reduzida') done = `${files[0].name}: a imagem foi reduzida de ${mb(file.size)} para ${mb(files[0].size)}, para o Claude conseguir ler.`;
      if (p.how === 'dividida') done = `${file.name}: a captura foi dividida em ${files.length} partes, em ordem, para o Claude conseguir ler o texto.`;
      if (p.how === 'falhou') done = `${file.name} foi como está: não deu para ajustar a imagem. Para o Claude ler, suba uma versão menor ou em partes.`;
    }
    await sendAll(kind, files, files.length, done);
    setStep(null);
  };
  const retry = async () => { if (!rest || step) return; onStart(); await sendAll(rest.kind, rest.files, rest.total, `As ${rest.total} partes estão na mesa, em ordem.`); setStep(null); };

  const part = rest ? rest.total - rest.files.length + 1 : 0;
  const stuck = rest && { kind: rest.kind, retry, text: `A parte ${part} de ${rest.total} (${rest.files[0].name}) não foi enviada. ${rest.reason} ${part > 1 ? 'As anteriores já estão na mesa.' : ''}`.trim() };
  return { step, upload, stuck };
}
