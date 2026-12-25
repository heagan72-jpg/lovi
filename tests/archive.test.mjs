// The download of everything: a real .zip, nothing silently left out, no surprises spoiled. Run: node tests/archive.test.mjs
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { archiveMemories, crc32 } from '../src/utils/memoryArchive.js';

const bytes = new TextEncoder().encode('hello'); assert.equal(crc32(bytes), 0x3610A686); if (zlib.crc32) assert.equal(crc32(bytes), zlib.crc32(bytes));
const photo = `data:image/png;base64,${Buffer.from([137, 80, 78, 71, 1, 2, 3]).toString('base64')}`;
const { blob, photos, missing } = await archiveMemories({
  names: 'A & <b>',
  memories: [{ title: '../../Pantai: Bali?', imageUrl: photo, note: '<script>alert(1)</script>' }, { title: 'Gone', imageUrl: 'blob:nodata:gone' }, { title: 'Page', imageUrl: 'data:text/html,hi' }],
  letters: [{ id: 'letter_1766448000000_ab', title: 'Hi', content: 'Dear you', date: 'Just now', sender: 'A' }],
  capsules: [{ title: 'Wait', content: 'the secret', photoUrl: photo, isSealed: true }, { title: 'Opened', content: 'the inside', isSealed: false }],
});
assert.equal(photos, 1); assert.equal(missing, 2);

// Read it back the way an unzip program does: from the list at the end
const zip = Buffer.from(await blob.arrayBuffer()); const end = zip.length - 22; assert.equal(zip.readUInt32LE(end), 0x06054B50);
const files = {}; let at = zip.readUInt32LE(end + 16);
for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
  assert.equal(zip.readUInt32LE(at), 0x02014B50); const size = zip.readUInt32LE(at + 24); const n = zip.readUInt16LE(at + 28); const start = zip.readUInt32LE(at + 42);
  assert.equal(zip.readUInt32LE(start), 0x04034B50); const data = zip.subarray(start + 30 + n, start + 30 + n + size);
  assert.equal(crc32(data), zip.readUInt32LE(at + 16)); files[zip.toString('utf8', at + 46, at + 46 + n)] = data; at += 46 + n;
}
assert.equal(at, end); assert.deepEqual(Object.keys(files), ['Open me.html', 'photos/001 Pantai Bali.png']);
assert.equal(files['photos/001 Pantai Bali.png'].length, 7);
const page = files['Open me.html'].toString();
assert(!page.includes('<script') && page.includes('photos/001%20Pantai%20Bali.png') && page.includes('Dear you') && !page.includes('Just now'));
assert(!page.includes('the secret') && page.includes('the inside'));
console.log('memory download ok');
