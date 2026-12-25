/**
 * calendarHelper.js
 * Utilities for exporting Lovi events to Google Calendar and Apple Calendar (.ics)
 */

const pad = (n) => String(n).padStart(2, '0');

function formatUtcIso(d) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

function parseEventDates(event) {
  const dateStr = event.date || new Date().toISOString().split('T')[0];
  const timeStr = event.time || '20:00';
  
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hours, mins] = timeStr.split(':').map(Number);

  const startDate = new Date(year, month - 1, day, hours || 0, mins || 0, 0);
  // Default duration: 1 hour
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

  return { startDate, endDate };
}

/**
 * Generate Google Calendar Web URL
 */
export function getGoogleCalendarUrl(event) {
  const { startDate, endDate } = parseEventDates(event);
  const title = encodeURIComponent(event.title || 'Lovi Shared Date');
  
  const noteContent = event.note ? `${event.note}\n\n` : '';
  const creator = event.createdBy ? `Planned with ${event.createdBy}\n` : '';
  const details = encodeURIComponent(
    `${noteContent}${creator}❤️ Created in Lovi — Cozy Space for Long-Distance Couples`
  );
  const location = encodeURIComponent('Lovi Cozy Space / Video Call');
  const dates = `${formatUtcIso(startDate)}/${formatUtcIso(endDate)}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}

/**
 * Open Google Calendar in a new tab
 */
export function openGoogleCalendar(event) {
  const url = getGoogleCalendarUrl(event);
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Generate and download Apple Calendar (.ics) file
 * Compatible with iOS Calendar, macOS Calendar, Microsoft Outlook, and standard iCal readers
 */
export function downloadAppleCalendarIcs(event) {
  const { startDate, endDate } = parseEventDates(event);
  const title = (event.title || 'Lovi Shared Date').replace(/[,;\\]/g, '\\$&');
  const noteLines = (event.note ? `${event.note}\n\n` : '') + 
    (event.createdBy ? `Planned with ${event.createdBy}\n` : '') + 
    'Created in Lovi — Cozy Space for Long-Distance Couples ❤️';
  const description = noteLines.replace(/\n/g, '\\n').replace(/[,;\\]/g, '\\$&');
  const location = 'Lovi Cozy Space / Video Call';

  const nowIso = formatUtcIso(new Date());
  const startIso = formatUtcIso(startDate);
  const endIso = formatUtcIso(endDate);
  const uid = `lovi-${event.id || Date.now()}@lovi.space`;

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lovi//Long Distance Couples Space//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Lovi Shared Dates',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowIso}`,
    `DTSTART:${startIso}`,
    `DTEND:${endIso}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: ${title}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:Upcoming date today: ${title}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  const icsData = icsLines.join('\r\n');
  const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8' });
  const downloadUrl = URL.createObjectURL(blob);

  const cleanFilename = (event.title || 'lovi_date')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const tempLink = document.createElement('a');
  tempLink.href = downloadUrl;
  tempLink.setAttribute('download', `${cleanFilename || 'date'}.ics`);
  document.body.appendChild(tempLink);
  tempLink.click();
  document.body.removeChild(tempLink);
  URL.revokeObjectURL(downloadUrl);
}
