/* Firebase tiruan untuk ujian (API modular, subset yang digunakan oleh src/js/fb.js). */
let apps = [];
export function getApps() { return apps }
export function initializeApp(cfg) { const a = { options: cfg, name: '[DEFAULT]' }; apps.push(a); return a }
