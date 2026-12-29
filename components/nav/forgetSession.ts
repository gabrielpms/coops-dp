/** Ao sair da conta: apaga o que a plataforma guardou nesta aba, como as notas não salvas. O resto do navegador não é tocado. */
export function forgetSession() {
  try { Object.keys(sessionStorage).filter((k) => k.startsWith('coops:')).forEach((k) => sessionStorage.removeItem(k)); } catch { /* sem armazenamento, não há o que apagar */ }
}
