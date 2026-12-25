/**
 * activityHelper.js
 * Comprehensive real-life routine schedule and activity metadata for Lovi.
 * Provides realistic time-of-day activity calculation and dynamic prop descriptions.
 */

import { getServerTime } from './serverTime';
import { getDSTAwareOffset, getPersonLocalHour, resolvePersonTimezone } from './worldCities';

export const REAL_LIFE_ROUTINE = [
  { startHour: 0, endHour: 7, activity: 'sleep', title: 'Rest & Deep Sleep', icon: '💤', verb: 'fast asleep & dreaming peacefully', badge: 'SLEEPING PEACEFULLY', cta: 'Whisper Goodnight to' },
  { startHour: 7, endHour: 8.5, activity: 'coffee', title: 'Morning Coffee & Breakfast', icon: '☕', verb: 'enjoying a warm morning coffee & waking up', badge: 'MORNING COFFEE', cta: 'Share Coffee with' },
  { startHour: 8.5, endHour: 12, activity: 'class', title: 'Attending Class / Lecture', icon: '📚', verb: 'attending lecture & taking notes in class', badge: 'IN CLASS', cta: "Join Study Session with" },
  { startHour: 12, endHour: 13.5, activity: 'chill', title: 'Lunch & Lo-Fi Chill', icon: '🎧', verb: 'having a lunch break & listening to lo-fi tunes', badge: 'LUNCH & CHILL', cta: 'Chill with' },
  { startHour: 13.5, endHour: 17.5, activity: 'laptop', title: 'Working on Laptop', icon: '💻', verb: 'focused on laptop work & deep study session', badge: 'AT LAPTOP', cta: 'Work alongside' },
  { startHour: 17.5, endHour: 19.5, activity: 'gym', title: 'Gym Workout & Fitness', icon: '🏋️', verb: 'at the gym doing fitness reps & workout sets', badge: 'WORKING OUT', cta: 'Cheer on' },
  { startHour: 19.5, endHour: 23, activity: 'chill', title: 'Evening Lo-Fi Wind Down', icon: '🎧', verb: 'relaxing with cozy music & winding down', badge: 'COZY WIND DOWN', cta: 'Relax with' },
  { startHour: 23, endHour: 24, activity: 'sleep', title: 'Tucking into Bed', icon: '💤', verb: 'getting cozy under the blankets for sleep', badge: 'HEADING TO BED', cta: 'Whisper Goodnight to' },
];

export const ACTIVITY_DETAILS = {
  class: {
    id: 'class',
    title: 'Having Class / Studying',
    icon: '📚',
    verb: 'attending class & taking handwritten notes',
    badge: 'IN CLASS',
    cta: 'Study with',
    roomDesc: 'Sitting at study desk with notebooks & pen',
    accent: '#4A6B82',
  },
  laptop: {
    id: 'laptop',
    title: 'Working on Laptop',
    icon: '💻',
    verb: 'focused on laptop work & typing away',
    badge: 'ON LAPTOP',
    cta: 'Work alongside',
    roomDesc: 'Sitting at laptop station with glowing screen',
    accent: '#2B3A4C',
  },
  gym: {
    id: 'gym',
    title: 'Gym Workout',
    icon: '🏋️',
    verb: 'at the gym lifting dumbbells & doing fitness reps',
    badge: 'WORKING OUT',
    cta: 'Cheer on',
    roomDesc: 'On gym workout mat lifting dumbbells',
    accent: '#8C4336',
  },
  coffee: {
    id: 'coffee',
    title: 'Coffee / Tea Break',
    icon: '☕',
    verb: 'sipping warm coffee from your matching mug',
    badge: 'COFFEE BREAK',
    cta: 'Have coffee with',
    roomDesc: 'Sitting with steaming warm ceramic mug',
    accent: '#8C6E52',
  },
  chill: {
    id: 'chill',
    title: 'Lo-Fi Chill & Tunes',
    icon: '🎧',
    verb: 'listening to lo-fi beats with cozy headphones',
    badge: 'LO-FI CHILL',
    cta: 'Listen with',
    roomDesc: 'Relaxing on the cushion with headphones on',
    accent: '#5E7A68',
  },
  sleep: {
    id: 'sleep',
    title: 'Rest & Sleep',
    icon: '💤',
    verb: 'fast asleep & resting peacefully',
    badge: 'SLEEPING',
    cta: 'Whisper Goodnight to',
    roomDesc: 'Tucked into bed resting peacefully',
    accent: '#3D4D63',
  },
  roam: {
    id: 'roam',
    title: 'Free Roam',
    icon: '🚶',
    verb: 'strolling happily around the cozy room',
    badge: 'IN ROOM',
    cta: 'Walk with',
    roomDesc: 'Walking freely around the room',
    accent: '#6B7A68',
  },
  movie: {
    id: 'movie',
    title: 'Watching YouTube',
    icon: '🍿',
    verb: 'watching YouTube videos together on the couch',
    badge: 'WATCHING YOUTUBE',
    cta: 'Watch together with',
    roomDesc: 'Snuggled up watching YouTube with popcorn',
    accent: '#E11D48',
  },
};

/**
 * Calculates current local hour (fractional, e.g. 11.98 for 11:59) from timezone offset or person
 */
export function getLocalHourForOffset(timezoneOffset, person = null) {
  const now = getServerTime();
  if (person) {
    return getPersonLocalHour(person, now);
  }
  const effectiveOffset = typeof timezoneOffset === 'number' ? timezoneOffset : 0;
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const targetDate = new Date(utc + (3600000 * effectiveOffset));
  return targetDate.getUTCHours() + (targetDate.getUTCMinutes() / 60);
}

/**
 * Gets real-life routine activity based on local time hour
 */
export function getRoutineActivityForTime(timezoneOffset, person = null) {
  const hour = getLocalHourForOffset(timezoneOffset, person);
  const match = REAL_LIFE_ROUTINE.find(slot => hour >= slot.startHour && hour < slot.endHour);
  return match || REAL_LIFE_ROUTINE[0];
}

/**
 * Resolves the effective activity for a person (Alex or Sam).
 * If person.currentActivity is 'auto' (or not set), uses real-life routine by DST-aware local time!
 */
export function getEffectiveActivity(person) {
  if (!person) return 'class';
  const rawActivity = person.currentActivity;
  if (!rawActivity || rawActivity === 'auto') {
    const routine = getRoutineActivityForTime(person.timezoneOffset, person);
    return routine.activity;
  }
  return rawActivity;
}

/**
 * Returns complete activity info including icon, verb, badge, etc.
 */
export function getActivityInfo(activityId, person = null) {
  const effectiveId = (activityId === 'auto' && person) 
    ? getEffectiveActivity(person) 
    : (activityId || 'class');
  
  return ACTIVITY_DETAILS[effectiveId] || ACTIVITY_DETAILS['class'];
}
