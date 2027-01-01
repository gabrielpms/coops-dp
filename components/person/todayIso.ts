const brasilia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** AAAA-MM-DD de hoje em Brasília, a data padrão de um registro. Em UTC, depois das 21h já seria o dia seguinte. */
export const todayIso = (now = new Date()) => brasilia.format(now);
