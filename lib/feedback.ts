/** Quem registrou o feedback, quando foi a própria pessoa do perfil: a tela mostra ao lado do autor informado. Null nos outros casos. */
export function selfRecorded(e: { type: string; createdById: string | null }, person: { userId: string | null; name: string }, viewerId: string): string | null {
  if (e.type !== 'FEEDBACK' || !e.createdById || e.createdById !== person.userId) return null;
  return person.userId === viewerId ? 'registrado por você' : `registrado por ${person.name}`;
}
