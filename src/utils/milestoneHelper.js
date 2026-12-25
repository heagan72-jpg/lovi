// Helper utilities for Couple Birthdays & Anniversary Milestones

export const DEFAULT_MILESTONES = {
  anniversaryDate: '2024-08-14', // When you two started dating
  userBirthday: '1998-11-20',   // User's birthday (e.g., Alex - Nov 20)
  partnerBirthday: '1999-04-16', // Partner's birthday (e.g., Sam - Apr 16)
  autoAddToReminders: true,
};

/**
 * Calculates the next upcoming occurrence (this year or next year) for an annual milestone.
 * @param {string} dateString - "YYYY-MM-DD"
 * @returns {string} - "YYYY-MM-DD" of next occurrence
 */
export function getNextOccurrenceDate(dateString) {
  if (!dateString) return null;
  const parts = dateString.split('-');
  if (parts.length < 3) return null;

  const month = parseInt(parts[1], 10); // 1 - 12
  const day = parseInt(parts[2], 10);   // 1 - 31

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentYear = today.getFullYear();

  let targetDate = new Date(currentYear, month - 1, day);
  targetDate.setHours(0, 0, 0, 0);

  // If this year's date has already passed today, next occurrence is next year
  if (targetDate < today) {
    targetDate = new Date(currentYear + 1, month - 1, day);
  }

  const y = targetDate.getFullYear();
  const m = String(targetDate.getMonth() + 1).padStart(2, '0');
  const d = String(targetDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Calculates total days together from anniversary date to today.
 * @param {string} anniversaryDateString - "YYYY-MM-DD"
 * @returns {number}
 */
export function getDaysTogether(anniversaryDateString) {
  if (!anniversaryDateString) return 0;
  const start = new Date(anniversaryDateString + 'T00:00:00');
  if (isNaN(start.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffTime = today - start;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

/**
 * Calculates ordinal year for the next anniversary (e.g. 1st, 2nd, 3rd anniversary).
 * @param {string} anniversaryDateString 
 * @param {string} nextAnniversaryDateString 
 * @returns {number}
 */
export function getNextAnniversaryOrdinal(anniversaryDateString, nextAnniversaryDateString) {
  if (!anniversaryDateString || !nextAnniversaryDateString) return 1;
  const startYear = parseInt(anniversaryDateString.split('-')[0], 10);
  const nextYear = parseInt(nextAnniversaryDateString.split('-')[0], 10);
  return Math.max(1, nextYear - startYear);
}

/**
 * Friendly readable countdown string for upcoming milestone (e.g. "In 14 days", "Tomorrow!").
 * @param {string} dateString - "YYYY-MM-DD"
 * @returns {string}
 */
export function getMilestoneCountdown(dateString) {
  if (!dateString) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateString + 'T00:00:00');
  target.setHours(0, 0, 0, 0);

  const diffMs = target - today;
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today! 🎉';
  if (diffDays === 1) return 'Tomorrow! ✨';
  if (diffDays < 0) return 'Passed';
  if (diffDays < 30) return `In ${diffDays} days`;
  const months = Math.floor(diffDays / 30);
  const remDays = diffDays % 30;
  return remDays > 0 ? `In ${months}mo ${remDays}d` : `In ${months} months`;
}

/**
 * Formats a date into a clean month + day string (e.g. "Nov 20", "Aug 14").
 * @param {string} dateString - "YYYY-MM-DD"
 * @returns {string}
 */
export function formatMilestoneMonthDay(dateString) {
  if (!dateString) return '';
  const parts = dateString.split('-');
  if (parts.length < 3) return dateString;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  return `${monthNames[monthIdx] || ''} ${day}`;
}
