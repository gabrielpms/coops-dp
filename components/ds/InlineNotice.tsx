import type { ReactNode } from 'react';

/** Aviso que responde a uma ação (regra 02): aparece no lugar da ação, em fundo cheio com texto preto, sem contorno colorido. */
export function InlineNotice({ severity = 'block', children, action, role = 'alert' }: { severity?: 'block' | 'warn' | 'info'; children: ReactNode; action?: { label: string; onClick: () => void }; /** `status` quando só confirma o que deu certo */ role?: 'alert' | 'status' }) {
  return (
    <div role={role} className="coops-anotice" data-sev={severity}>
      <span>{children}</span>
      {action && <button type="button" className="coops-abtn" onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}
