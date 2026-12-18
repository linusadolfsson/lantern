export function getStorage() { return {}; }
export function ref(s, p) { return { fullPath: p }; }
export function uploadBytesResumable() { return { on() {}, cancel() {}, then(r) { r({}); } }; }
export async function deleteObject() {}
