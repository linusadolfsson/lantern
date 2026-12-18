const user = window.__MOCK_USER === null ? null : Object.assign({ email: 'admin@examplestudio.com', emailVerified: true, uid: 'u-admin', displayName: 'Test Admin', photoURL: '' }, window.__MOCK_USER || {});
const auth = { currentUser: user };
export function getAuth() { return auth; }
export class GoogleAuthProvider { setCustomParameters() {} }
export async function signInWithPopup() { return { user }; }
export function onAuthStateChanged(a, cb) { setTimeout(() => cb(auth.currentUser), 10); return () => {}; }
export async function signOut() { auth.currentUser = null; }
