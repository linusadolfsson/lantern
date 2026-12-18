/* Workspace: makes the light copy of every clip added in the Media hub.
   A clip lands in storage at hubup/{uid}/{clipId}/{file}. This turns it into a 720p MP4 and a still picture
   under hubprev/, and writes where they are to hubvideo/{clipId}. The original is left untouched. */
const { onObjectFinalized } = require('firebase-functions/v2/storage');
const admin = require('firebase-admin');
const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ffmpeg = require('ffmpeg-static');

admin.initializeApp();

/* Must be the region the storage bucket was created in. */
const REGION = '{{REGION}}';
const BUCKET = '{{STORAGE_BUCKET}}';
const LIMIT_MS = 500 * 1000;

function run(args, okCodes) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpeg, ['-hide_banner', '-nostdin'].concat(args));
    let err = '';
    const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('The clip took too long to convert.')); }, LIMIT_MS);
    p.stderr.on('data', d => { err = (err + d).slice(-20000); });
    p.on('error', e => { clearTimeout(t); reject(e); });
    p.on('close', code => { clearTimeout(t); if ((okCodes || [0]).includes(code)) resolve(err); else reject(new Error('ffmpeg stopped with code ' + code + ': ' + err.slice(-300))); });
  });
}
const encodeArgs = (input, out) => ['-y', '-i', input, '-map', '0:v:0', '-map', '0:a:0?', '-vf', "scale=-2:'min(720,ih)',format=yuv420p",
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-movflags', '+faststart', '-max_muxing_queue_size', '2048', out];
const rm = f => { try { fs.unlinkSync(f); } catch (e) { /* not there */ } };

/* Once the sync script has filed an original in Drive (fileId is set), the copy in storage is no longer needed. */
async function sweep(bucket) {
  const q = await admin.firestore().collection('hubvideo').where('state', '==', 'ready').get();
  for (const d of q.docs) {
    const x = d.data();
    if (x.fileId && x.src && !x.srcGone) { await bucket.file(x.src).delete().catch(() => {}); await d.ref.update({ srcGone: true, srcUrl: '' }).catch(() => {}); }
  }
}

exports.hubVideoPreview = onObjectFinalized({ bucket: BUCKET, region: REGION, memory: '8GiB', cpu: 4, timeoutSeconds: 540, concurrency: 1, maxInstances: 3 }, async event => {
  const file = event.data, name = file.name || '', m = name.match(/^hubup\/[^/]+\/([^/]+)\/[^/]+$/);
  if (!m) return;
  await sweep(admin.storage().bucket(file.bucket)).catch(e => console.error('sweep', e));
  const id = m[1], ref = admin.firestore().collection('hubvideo').doc(id), bucket = admin.storage().bucket(file.bucket), src = bucket.file(name);
  const snap = await ref.get();
  if (!snap.exists) { await src.delete().catch(() => {}); return; }
  if (snap.data().state === 'ready') return;
  const url = (p, tok) => 'https://firebasestorage.googleapis.com/v0/b/' + file.bucket + '/o/' + encodeURIComponent(p) + '?alt=media&token=' + tok;
  const tmp = os.tmpdir(), out = path.join(tmp, id + '.mp4'), jpg = path.join(tmp, id + '.jpg'), local = path.join(tmp, id + '.src');
  try {
    const srcTok = crypto.randomUUID();
    await src.setMetadata({ metadata: { firebaseStorageDownloadTokens: srcTok } });
    const srcUrl = url(name, srcTok);
    await ref.update({ state: 'converting', srcUrl, err: '' });
    if (/^image\//.test(String(file.contentType || ''))) {
      /* A picture or a GIF needs no conversion: it gets a small still for the grid, and the original is what is shown. */
      const still = ['-frames:v', '1', '-vf', "scale='min(640,iw)':-2", '-q:v', '4', jpg];
      await run(['-y', '-i', srcUrl].concat(still)).catch(async () => { await src.download({ destination: local }); await run(['-y', '-i', local].concat(still)).catch(() => {}); });
      let posterUrl = '';
      if (fs.existsSync(jpg)) { const tok = crypto.randomUUID(); await bucket.upload(jpg, { destination: 'hubprev/' + id + '.jpg', metadata: { contentType: 'image/jpeg', cacheControl: 'private, max-age=31536000', metadata: { firebaseStorageDownloadTokens: tok } } }); posterUrl = url('hubprev/' + id + '.jpg', tok); }
      await ref.update({ state: 'ready', kind: 'image', prevUrl: '', posterUrl, convertedAt: admin.firestore.FieldValue.serverTimestamp() });
      return;
    }
    try { await run(encodeArgs(srcUrl, out)); }
    catch (first) {
      /* Reading over the network failed. Fetch the whole file and try once more. */
      if (/too long/.test(String(first.message)) || Number(file.size) > 3 * 1024 * 1024 * 1024) throw first;
      rm(out); await src.download({ destination: local }); await run(encodeArgs(local, out)); rm(local);
    }
    const info = await run(['-i', out], [0, 1]);
    const d = info.match(/Duration:\s*(\d+):(\d+):([\d.]+)/), wh = info.match(/Video:.*?\s(\d{2,5})x(\d{2,5})/);
    const dur = d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : 0;
    await run(['-y', '-ss', String(Math.min(1, dur / 2).toFixed(2)), '-i', out, '-frames:v', '1', '-vf', 'scale=640:-2', '-q:v', '4', jpg]).catch(() => {});
    if (!fs.existsSync(jpg)) await run(['-y', '-i', out, '-frames:v', '1', '-vf', 'scale=640:-2', '-q:v', '4', jpg]).catch(() => {});
    const put = async (from, to, type) => { const tok = crypto.randomUUID(); await bucket.upload(from, { destination: to, metadata: { contentType: type, cacheControl: 'private, max-age=31536000', metadata: { firebaseStorageDownloadTokens: tok } } }); return url(to, tok); };
    const prevUrl = await put(out, 'hubprev/' + id + '.mp4', 'video/mp4');
    const posterUrl = fs.existsSync(jpg) ? await put(jpg, 'hubprev/' + id + '.jpg', 'image/jpeg') : '';
    await ref.update({ state: 'ready', prevUrl, posterUrl, dur: Math.round(dur), w: wh ? Number(wh[1]) : 0, h: wh ? Number(wh[2]) : 0, prevSize: fs.statSync(out).size, convertedAt: admin.firestore.FieldValue.serverTimestamp() });
  } catch (e) {
    console.error('hubVideoPreview', id, e);
    const gone = e && (e.code === 5 || /NOT_FOUND|No document to update/.test(String(e.message)));
    if (gone) { await Promise.all([src.delete(), bucket.file('hubprev/' + id + '.mp4').delete(), bucket.file('hubprev/' + id + '.jpg').delete()].map(p => p.catch(() => {}))); }
    else await ref.update({ state: 'failed', err: /too long/.test(String(e.message)) ? 'The clip took too long to convert.' : 'The clip could not be converted.' }).catch(() => {});
  } finally { rm(out); rm(jpg); rm(local); }
});
