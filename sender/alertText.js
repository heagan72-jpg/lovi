// Shared by the app and the sender (sender/api/push.js): what each alert says and where it opens.
// The wording never includes what someone wrote, because alerts show on a locked phone.
export const PUSH_PUBLIC_KEY = 'BIs0jBb0PvlqZcLf65vHjjC7373zo795MOOhxth6uCXC01u78GyFBV9imoZPEhW0Nk15v_TRV5vMkPH7ZDRjroY';

const ALERTS = {
  hug: ['sent you a hug', 'Open Lovi to send one back.', 'dashboard'],
  letter: ['wrote you a letter', 'It is waiting in Letters.', 'letters'],
  note: ['left you a note', 'Open Lovi to read it.', 'letters'],
  capsule: ['made you a time capsule', 'See when it opens.', 'letters'],
  photo: ['saved your new photo strip', 'Have a look in Photos.', 'memories'],
  memory: ['added a memory', 'Have a look in Photos.', 'memories'],
  song: ['added a song', 'It is in your playlist now.', 'dashboard'],
  date: ['planned a date', 'See when it is.', 'dashboard'],
  booth: ['is waiting in the photobooth', 'Tap to take pictures together.', 'photobooth']
};

export function alertFor(kind, name, room) {
  if (kind === 'test') return { title: 'Alerts are working', body: 'This is how you will hear from Lovi.', url: '/#settings', tag: 'lovi-test' };
  if (!Object.hasOwn(ALERTS, kind)) return null;
  const [what, body, page] = ALERTS[kind];
  const who = (typeof name === 'string' && name.trim().slice(0, 40)) || 'Your partner';
  const booth = kind === 'booth' && /^[A-Z0-9-]{2,40}$/i.test(room || '') ? `?booth=${room}` : '';
  return { title: `${who} ${what}`, body, url: `/${booth}#${page}`, tag: `lovi-${kind}` };
}
