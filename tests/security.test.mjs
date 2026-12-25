// node tests/security.test.mjs
import assert from 'node:assert/strict';
import { sanitizeText } from '../src/utils/security.js';
for (const t of ["You're the only one, honey. Come on, one more song?", 'Siren sounds (bonus)', 'x < 3 and only = 2', 'online\non Monday'])
  assert.equal(sanitizeText(t), t);
assert(!/onerror|alert/.test(sanitizeText('<img src=x onerror=alert(1)>')));
assert(!/onload|onclick/.test(sanitizeText('<svg onload="a()" onclick=\'b()\'>hi')));
assert(!/onload/.test(sanitizeText('<svg/onload=a()>')));
assert(!/script/i.test(sanitizeText('<script>x</script><a href="javascript:x()">')));
const t = Date.now(); sanitizeText('<a '.repeat(1600)); assert(Date.now() - t < 500);
console.log('security ok');
