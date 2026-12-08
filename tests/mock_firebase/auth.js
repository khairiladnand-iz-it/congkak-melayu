/* Auth tiruan: setiap tab ada pengguna sendiri (seperti dua peranti). */
const subs = [];
const mk = (o) => Object.assign({ isAnonymous: true, displayName: null, photoURL: null, providerData: [] }, o);
const auth = { currentUser: null, async authStateReady() {} };
const set = u => { auth.currentUser = u; window.__mockUid = u ? u.uid : null; for (const f of subs) f(u) };
const rid = () => Math.random().toString(36).slice(2, 10);
export function getAuth() { return auth }
export function onAuthStateChanged(a, f) { subs.push(f); setTimeout(() => f(auth.currentUser), 0); return () => {} }
export async function signInAnonymously() { set(mk({ uid: 'anon' + rid() })); return { user: auth.currentUser } }
class P { constructor() { this.params = {} } setCustomParameters(p) { this.params = p } static credentialFromError() { return null } }
export class GoogleAuthProvider extends P { get providerId() { return 'google.com' } }
export class FacebookAuthProvider extends P { get providerId() { return 'facebook.com' } }
const prof = p => ({ isAnonymous: false, displayName: window.__mockNama || 'Khairil Izwan', photoURL: '',
  providerData: [{ providerId: p.providerId, displayName: window.__mockNama || 'Khairil Izwan' }] });
/* uid tetap per "akaun" supaya dua tab yang log masuk dengan akaun sama berkongsi data */
const uidOf = p => (p.providerId.split('.')[0]) + '-' + (window.__mockAkaun || 'khairil');
export async function signInWithPopup(a, p) { if (window.__mockTolak) throw Object.assign(new Error('x'), { code: window.__mockTolak }); set(mk(Object.assign({ uid: uidOf(p) }, prof(p)))); return { user: auth.currentUser } }
export async function linkWithPopup(u, p) {
  if (window.__mockTolak) throw Object.assign(new Error('x'), { code: window.__mockTolak });
  set(mk(Object.assign({ uid: u.uid }, prof(p)))); return { user: auth.currentUser }
}
export async function signInWithCredential() { throw new Error('tiada') }
export async function signInWithRedirect() { throw Object.assign(new Error('x'), { code: 'auth/operation-not-supported-in-this-environment' }) }
export async function signOut() { set(null) }
