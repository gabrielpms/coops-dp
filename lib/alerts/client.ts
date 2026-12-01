/** Regra 04 · o app avisa que a pessoa tentou uma ação afetada (ex.: 'run-analysis'); avisos dispensados com esse trigger voltam. */
export const RETRIGGER_EVENT = 'coops:alert-retrigger';
export const SHEET_EVENT = 'coops:sheet-open'; // regra: uma bottom sheet por vez na app
export const retriggerAlerts = (actionKey: string) => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(RETRIGGER_EVENT, { detail: actionKey })); };
