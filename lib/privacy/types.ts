// O que as rotas de "Dados da pessoa" devolvem às telas.

/** Pedido de exclusão da própria pessoa. Com `refused`, o pedido terminou: ela lê o motivo e pode pedir de novo. */
export type MyDeletion = {
  id: string; createdAt: string;
  /** Só os projetos em que alguém precisa aprovar. */
  projects: { projectId: string; projectName: string; /** nomes de quem pode responder agora */ approvers: string[]; answered: boolean }[];
  refused: { projectName: string; reason: string; at: string } | null;
} | null;

/** Projeto que a pessoa criou e em que há outras contas: precisa passar adiante antes de pedir. */
export type OwnedProject = { id: string; name: string; /** quem pode receber o projeto; vazio se não há outro manager */ managers: { userId: string; name: string }[] };

/** `GET /api/me/deletion`. */
export type DeletionStatus = { deletion: MyDeletion; ownsProjects: OwnedProject[]; /** há quem precise aprovar; falso: a conta some na hora do pedido */ waits: boolean };
/** `POST /api/me/deletion`: 201 com a situação, ou 200 quando não havia o que esperar. O 409 traz `{ error, code: 'OWNS_PROJECT', projects: OwnedProject[] }`. */
export type DeletionRequested = DeletionStatus | { deleted: true };

/** `GET /api/deletions/[id]`: só os projetos em que quem pede pode responder. */
export type DeletionReview = { id: string; person: { name: string }; createdAt: string; days: number; projects: { projectId: string; projectName: string; answered: boolean }[] };
/** `POST /api/deletions/[id]`. `keepRecords` é obrigatório ao aprovar; `reason`, ao recusar. */
export type DeletionAnswerInput = { projectId: string; approve: true; keepRecords: boolean } | { projectId: string; approve: false; reason: string };
/** `deleted`: era a última aprovação, e a conta já não existe. */
export type DeletionAnswered = { ok: true; deleted: boolean };

/** `POST /api/people/[personId]/health/consent`. O `DELETE` devolve `{ consentAt: null }`. */
export type HealthConsent = { consentAt: string | null };
