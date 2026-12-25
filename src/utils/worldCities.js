/**
 * Comprehensive World Cities & Timezones Database for Lovi
 * Covers major cities and regions across all continents with flags, coordinates, and timezone offsets.
 */

/**
 * Resolves the canonical IANA timezone identifier for any given city, country, or location name.
 */
export function resolveIANATimezone(city = '', country = '') {
  const cleanCity = (city || '').toLowerCase().trim();
  const cleanCountry = (country || '').toLowerCase().trim();
  const combined = `${cleanCity} ${cleanCountry}`.trim();

  // 1. Australia (Eastern & Central observe DST: 1st Sun Oct -> 1st Sun Apr)
  if (combined.includes('melbourne') || combined.includes('victoria')) return 'Australia/Melbourne';
  if (combined.includes('sydney') || combined.includes('new south wales') || combined.includes('nsw')) return 'Australia/Sydney';
  if (combined.includes('canberra') || combined.includes('act')) return 'Australia/Canberra';
  if (combined.includes('hobart') || combined.includes('tasmania')) return 'Australia/Hobart';
  if (combined.includes('adelaide') || combined.includes('south australia')) return 'Australia/Adelaide';
  if (combined.includes('brisbane') || combined.includes('queensland')) return 'Australia/Brisbane'; // No DST
  if (combined.includes('perth') || combined.includes('western australia')) return 'Australia/Perth'; // No DST
  if (combined.includes('darwin') || combined.includes('northern territory')) return 'Australia/Darwin'; // No DST

  // 2. New Zealand (Observes DST: last Sun Sep -> 1st Sun Apr)
  if (combined.includes('auckland') || combined.includes('wellington') || combined.includes('christchurch') || combined.includes('new zealand')) return 'Pacific/Auckland';

  // 3. Malaysia & Singapore (NO DST - always UTC+8)
  if (combined.includes('kuala lumpur') || combined.includes('malaysia') || combined.includes('penang') || combined.includes('johor') || combined.includes('selangor') || combined.includes('ipoh') || combined.includes('kuching') || combined.includes('malacca')) return 'Asia/Kuala_Lumpur';
  if (combined.includes('singapore')) return 'Asia/Singapore';

  // 4. East Asia (NO DST)
  if (combined.includes('tokyo') || combined.includes('osaka') || combined.includes('kyoto') || combined.includes('japan') || combined.includes('yokohama') || combined.includes('nagoya') || combined.includes('sapporo') || combined.includes('fukuoka')) return 'Asia/Tokyo';
  if (combined.includes('seoul') || combined.includes('korea') || combined.includes('busan') || combined.includes('incheon')) return 'Asia/Seoul';
  if (combined.includes('hong kong')) return 'Asia/Hong_Kong';
  if (combined.includes('taipei') || combined.includes('taiwan') || combined.includes('kaohsiung') || combined.includes('taichung')) return 'Asia/Taipei';
  if (combined.includes('beijing') || combined.includes('shanghai') || combined.includes('guangzhou') || combined.includes('shenzhen') || combined.includes('chengdu') || combined.includes('china')) return 'Asia/Shanghai';

  // 5. Southeast Asia (NO DST)
  if (combined.includes('jakarta') || combined.includes('surabaya') || combined.includes('bandung') || combined.includes('medan') || combined.includes('yogyakarta') || combined.includes('indonesia')) return 'Asia/Jakarta';
  if (combined.includes('bali') || combined.includes('denpasar')) return 'Asia/Makassar';
  if (combined.includes('bangkok') || combined.includes('chiang mai') || combined.includes('phuket') || combined.includes('thailand')) return 'Asia/Bangkok';
  if (combined.includes('manila') || combined.includes('cebu') || combined.includes('davao') || combined.includes('philippines')) return 'Asia/Manila';
  if (combined.includes('hanoi') || combined.includes('ho chi minh') || combined.includes('da nang') || combined.includes('vietnam')) return 'Asia/Ho_Chi_Minh';

  // 6. United Kingdom & Ireland (Observes DST: last Sun Mar -> last Sun Oct)
  if (combined.includes('london') || combined.includes('united kingdom') || combined.includes('manchester') || combined.includes('edinburgh') || combined.includes('birmingham') || combined.includes('glasgow')) return 'Europe/London';
  if (combined.includes('dublin') || combined.includes('ireland')) return 'Europe/Dublin';

  // 7. Europe (Observes DST: last Sun Mar -> last Sun Oct)
  if (combined.includes('paris') || combined.includes('france') || combined.includes('lyon') || combined.includes('marseille')) return 'Europe/Paris';
  if (combined.includes('berlin') || combined.includes('germany') || combined.includes('munich') || combined.includes('frankfurt') || combined.includes('hamburg')) return 'Europe/Berlin';
  if (combined.includes('rome') || combined.includes('italy') || combined.includes('milan') || combined.includes('florence') || combined.includes('venice')) return 'Europe/Rome';
  if (combined.includes('madrid') || combined.includes('spain') || combined.includes('barcelona') || combined.includes('valencia')) return 'Europe/Madrid';
  if (combined.includes('amsterdam') || combined.includes('netherlands') || combined.includes('rotterdam')) return 'Europe/Amsterdam';
  if (combined.includes('zurich') || combined.includes('geneva') || combined.includes('switzerland')) return 'Europe/Zurich';
  if (combined.includes('vienna') || combined.includes('austria')) return 'Europe/Vienna';
  if (combined.includes('brussels') || combined.includes('belgium')) return 'Europe/Brussels';
  if (combined.includes('stockholm') || combined.includes('sweden')) return 'Europe/Stockholm';
  if (combined.includes('oslo') || combined.includes('norway')) return 'Europe/Oslo';
  if (combined.includes('copenhagen') || combined.includes('denmark')) return 'Europe/Copenhagen';
  if (combined.includes('helsinki') || combined.includes('finland')) return 'Europe/Helsinki';
  if (combined.includes('athens') || combined.includes('greece')) return 'Europe/Athens';
  if (combined.includes('warsaw') || combined.includes('poland') || combined.includes('krakow')) return 'Europe/Warsaw';
  if (combined.includes('prague') || combined.includes('czech')) return 'Europe/Prague';
  if (combined.includes('lisbon') || combined.includes('portugal') || combined.includes('porto')) return 'Europe/Lisbon';

  // 8. North America (Observes DST: 2nd Sun Mar -> 1st Sun Nov)
  if (combined.includes('new york') || combined.includes('nyc') || combined.includes('boston') || combined.includes('miami') || combined.includes('atlanta') || combined.includes('washington') || combined.includes('philadelphia')) return 'America/New_York';
  if (combined.includes('los angeles') || combined.includes('san francisco') || combined.includes('seattle') || combined.includes('san diego') || combined.includes('california')) return 'America/Los_Angeles';
  if (combined.includes('chicago') || combined.includes('houston') || combined.includes('dallas') || combined.includes('austin') || combined.includes('texas')) return 'America/Chicago';
  if (combined.includes('denver') || combined.includes('salt lake') || combined.includes('colorado')) return 'America/Denver';
  if (combined.includes('phoenix') || combined.includes('arizona')) return 'America/Phoenix'; // NO DST
  if (combined.includes('honolulu') || combined.includes('hawaii')) return 'Pacific/Honolulu'; // NO DST
  if (combined.includes('anchorage') || combined.includes('alaska')) return 'America/Anchorage';
  if (combined.includes('toronto') || combined.includes('ottawa') || combined.includes('montreal')) return 'America/Toronto';
  if (combined.includes('vancouver')) return 'America/Vancouver';

  // 9. South America & Others
  if (combined.includes('santiago') || combined.includes('chile')) return 'America/Santiago'; // DST Sep 1st Sat -> Apr 1st Sat
  if (combined.includes('cairo') || combined.includes('egypt')) return 'Africa/Cairo'; // DST Apr last Fri -> Oct last Thu

  return null;
}

/**
 * Checks if a stored timezone clearly contradicts a given city (e.g. Melbourne city with Asia/Kuala_Lumpur tz)
 */
export function isContradictoryTimezone(city = '', timeZone = '') {
  if (!city || !timeZone) return false;
  const canonical = resolveIANATimezone(city);
  if (!canonical) return false;
  if (canonical.toLowerCase() === timeZone.toLowerCase()) return false;

  const canonicalRegion = canonical.split('/')[0];
  const tzRegion = timeZone.split('/')[0];
  if (canonicalRegion && tzRegion && canonicalRegion !== tzRegion) {
    return true;
  }

  const cleanCity = city.toLowerCase();
  if (cleanCity.includes('melbourne') && !timeZone.toLowerCase().includes('melbourne') && !timeZone.toLowerCase().includes('sydney')) {
    return true;
  }
  if (cleanCity.includes('sydney') && !timeZone.toLowerCase().includes('sydney') && !timeZone.toLowerCase().includes('melbourne')) {
    return true;
  }
  if (cleanCity.includes('tokyo') && !timeZone.toLowerCase().includes('tokyo')) {
    return true;
  }

  return false;
}

/**
 * Resolves the true canonical IANA timezone for a user or partner, rejecting stale/conflicting caches
 */
export function resolvePersonTimezone(personOrCity) {
  if (!personOrCity) return null;
  const city = typeof personOrCity === 'string' 
    ? personOrCity 
    : (personOrCity.city || personOrCity.cityName || '');
  const storedTz = typeof personOrCity === 'object' 
    ? (personOrCity.timeZone || personOrCity.timezone) 
    : null;

  const canonicalTz = resolveIANATimezone(city);
  if (canonicalTz) {
    if (!storedTz || isContradictoryTimezone(city, storedTz)) {
      return canonicalTz;
    }
    return storedTz;
  }

  if (storedTz) return storedTz;

  const details = findCityDetails(city);
  if (details?.timeZone) return details.timeZone;

  return null;
}

/**
 * Formats the real-world local time for any person or city with zero timezone offset pollution.
 */
export function formatPersonTime(personOrCity, date = new Date(), options = { hour: '2-digit', minute: '2-digit' }) {
  const effectiveDate = date instanceof Date ? date : new Date(date || Date.now());
  const tz = resolvePersonTimezone(personOrCity);
  if (tz) {
    try {
      return effectiveDate.toLocaleTimeString([], { timeZone: tz, ...options });
    } catch (e) {}
  }

  const offset = typeof personOrCity === 'number' 
    ? personOrCity 
    : getDSTAwareOffset(personOrCity, typeof personOrCity === 'object' ? personOrCity?.city : personOrCity, effectiveDate, tz);

  if (typeof offset === 'number' && !isNaN(offset)) {
    const utcMs = effectiveDate.getTime() + (effectiveDate.getTimezoneOffset() * 60000);
    const targetDate = new Date(utcMs + (3600000 * offset));
    return targetDate.toLocaleTimeString([], { timeZone: 'UTC', ...options });
  }

  return effectiveDate.toLocaleTimeString([], options);
}

/**
 * Returns fractional local hour (0.0 to 23.99) for a person/city, handling DST seamlessly.
 */
export function getPersonLocalHour(personOrCity, date = new Date()) {
  const effectiveDate = date instanceof Date ? date : new Date(date || Date.now());
  const tz = resolvePersonTimezone(personOrCity);
  if (tz) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: 'numeric',
        minute: 'numeric',
        hour12: false
      }).formatToParts(effectiveDate);
      let h = parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10);
      if (h === 24) h = 0;
      const m = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
      return h + (m / 60);
    } catch (e) {}
  }

  const offset = typeof personOrCity === 'number' 
    ? personOrCity 
    : getDSTAwareOffset(personOrCity, typeof personOrCity === 'object' ? personOrCity?.city : personOrCity, effectiveDate, tz);

  const utcMs = effectiveDate.getTime() + (effectiveDate.getTimezoneOffset() * 60000);
  const targetDate = new Date(utcMs + (3600000 * (typeof offset === 'number' ? offset : 0)));
  return targetDate.getUTCHours() + (targetDate.getUTCMinutes() / 60);
}

/**
 * Calculates the exact timezone offset in decimal hours using native Intl.DateTimeFormat.
 * Handles every international Daylight Saving Time transition automatically.
 */
export function getExactTimezoneOffset(timeZone, date = new Date()) {
  if (!timeZone) return null;
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getPart = (type) => parseInt(parts.find(p => p.type === type)?.value || '0', 10);
    const year = getPart('year');
    const month = getPart('month') - 1;
    const day = getPart('day');
    let hour = getPart('hour');
    if (hour === 24) hour = 0;
    const minute = getPart('minute');
    const second = getPart('second');

    const targetTimeAsUtc = Date.UTC(year, month, day, hour, minute, second);
    const actualUtc = date.getTime();
    const offsetHours = (targetTimeAsUtc - actualUtc) / 3600000;
    return Math.round(offsetHours * 4) / 4;
  } catch (e) {
    return null;
  }
}

/**
 * Returns the DST-corrected UTC offset for a given city, stored offset, or person object.
 * Perfectly balances both sides of couple time difference (e.g. Melbourne UTC+11 in Oct vs KL UTC+8 = 3 hours).
 */
export function getDSTAwareOffset(storedOffset, city = '', date = new Date(), customTimezone = null) {
  // If first argument is an object (e.g. currentUser or partner)
  if (typeof storedOffset === 'object' && storedOffset !== null) {
    const person = storedOffset;
    const resolvedPersonTz = resolvePersonTimezone(person);
    return getDSTAwareOffset(
      person.timezoneOffset,
      person.city || '',
      date,
      resolvedPersonTz
    );
  }

  const effectiveDate = date instanceof Date ? date : new Date(date || Date.now());
  const cityTz = resolveIANATimezone(city);
  const tz = (cityTz && (!customTimezone || isContradictoryTimezone(city, customTimezone)))
    ? cityTz
    : (customTimezone || cityTz);

  if (tz) {
    const exactOffset = getExactTimezoneOffset(tz, effectiveDate);
    if (typeof exactOffset === 'number' && !isNaN(exactOffset)) {
      return exactOffset;
    }
  }

  // --- Algorithmic Fallback for specific known regions if Intl is unavailable or custom city name ---
  const cityLower = (city || '').toLowerCase();

  // Australian Southeastern DST (Melbourne, Sydney, Canberra, Hobart)
  // Standard UTC+10 (AEST) -> Daylight Saving UTC+11 (AEDT) (1st Sun Oct -> 1st Sun Apr)
  const isAustEastern = (
    cityLower.includes('melbourne') ||
    cityLower.includes('sydney') ||
    cityLower.includes('canberra') ||
    cityLower.includes('hobart') ||
    cityLower.includes('victoria') ||
    cityLower.includes('tasmania')
  ) && !cityLower.includes('brisbane') && !cityLower.includes('perth') && !cityLower.includes('darwin');

  if (isAustEastern) {
    const y = effectiveDate.getFullYear();
    const getFirstSunday = (month) => {
      const d = new Date(y, month, 1);
      return new Date(y, month, 1 + ((7 - d.getDay()) % 7));
    };
    const dstStart = getFirstSunday(9);  // October 1st Sunday
    const dstEnd   = getFirstSunday(3);  // April 1st Sunday
    const isDST = effectiveDate >= dstStart || effectiveDate < dstEnd;
    return isDST ? 11 : 10;
  }

  // Australia Central (Adelaide, South Australia: UTC+9.5 -> UTC+10.5)
  if (cityLower.includes('adelaide') || cityLower.includes('south australia')) {
    const y = effectiveDate.getFullYear();
    const getFirstSunday = (month) => {
      const d = new Date(y, month, 1);
      return new Date(y, month, 1 + ((7 - d.getDay()) % 7));
    };
    const dstStart = getFirstSunday(9);
    const dstEnd   = getFirstSunday(3);
    const isDST = effectiveDate >= dstStart || effectiveDate < dstEnd;
    return isDST ? 10.5 : 9.5;
  }

  // New Zealand (Auckland, Wellington, Christchurch: UTC+12 -> UTC+13)
  if (cityLower.includes('auckland') || cityLower.includes('wellington') || cityLower.includes('christchurch') || cityLower.includes('new zealand')) {
    const y = effectiveDate.getFullYear();
    const getLastSunday = (month) => {
      const d = new Date(y, month + 1, 0);
      return new Date(y, month, d.getDate() - d.getDay());
    };
    const getFirstSunday = (month) => {
      const d = new Date(y, month, 1);
      return new Date(y, month, 1 + ((7 - d.getDay()) % 7));
    };
    const dstStart = getLastSunday(8); // Sep last Sunday
    const dstEnd   = getFirstSunday(3); // Apr 1st Sunday
    const isDST = effectiveDate >= dstStart || effectiveDate < dstEnd;
    return isDST ? 13 : 12;
  }

  // Return stored offset if valid numeric value
  if (typeof storedOffset === 'number' && !isNaN(storedOffset)) {
    return storedOffset;
  }

  // Default browser offset fallback
  return typeof window !== 'undefined' ? -(new Date().getTimezoneOffset() / 60) : 8;
}

/**
 * Returns comprehensive timezone metadata including active Daylight Saving Time (DST) status.
 */
export function getTimezoneDetails(personOrCityOrOffset, date = new Date()) {
  let storedOffset = null;
  let city = '';
  let timeZone = null;

  if (typeof personOrCityOrOffset === 'object' && personOrCityOrOffset !== null) {
    storedOffset = personOrCityOrOffset.timezoneOffset;
    city = personOrCityOrOffset.city || '';
    timeZone = personOrCityOrOffset.timeZone || personOrCityOrOffset.timezone || null;
  } else if (typeof personOrCityOrOffset === 'string') {
    city = personOrCityOrOffset;
  } else if (typeof personOrCityOrOffset === 'number') {
    storedOffset = personOrCityOrOffset;
  }

  const effectiveDate = date instanceof Date ? date : new Date(date || Date.now());
  const resolvedTz = timeZone || resolveIANATimezone(city);
  const effectiveOffset = getDSTAwareOffset(storedOffset, city, effectiveDate, resolvedTz);

  let isDST = false;
  let hasDST = false;
  let standardOffset = effectiveOffset;
  let dstOffset = effectiveOffset;

  if (resolvedTz) {
    try {
      const year = effectiveDate.getFullYear();
      const janOffset = getExactTimezoneOffset(resolvedTz, new Date(Date.UTC(year, 0, 15, 12, 0, 0)));
      const julOffset = getExactTimezoneOffset(resolvedTz, new Date(Date.UTC(year, 6, 15, 12, 0, 0)));
      if (typeof janOffset === 'number' && typeof julOffset === 'number') {
        hasDST = janOffset !== julOffset;
        standardOffset = Math.min(janOffset, julOffset);
        dstOffset = Math.max(janOffset, julOffset);
        isDST = hasDST && effectiveOffset > standardOffset;
      }
    } catch {}
  } else {
    const cityLower = city.toLowerCase();
    if (
      cityLower.includes('melbourne') ||
      cityLower.includes('sydney') ||
      cityLower.includes('canberra') ||
      cityLower.includes('hobart')
    ) {
      hasDST = true;
      standardOffset = 10;
      dstOffset = 11;
      isDST = effectiveOffset === 11;
    } else if (cityLower.includes('adelaide')) {
      hasDST = true;
      standardOffset = 9.5;
      dstOffset = 10.5;
      isDST = effectiveOffset === 10.5;
    } else if (cityLower.includes('auckland') || cityLower.includes('wellington')) {
      hasDST = true;
      standardOffset = 12;
      dstOffset = 13;
      isDST = effectiveOffset === 13;
    }
  }

  const sign = effectiveOffset >= 0 ? '+' : '';
  const formattedOffset = `UTC${sign}${effectiveOffset}`;

  return {
    offset: effectiveOffset,
    timeZone: resolvedTz,
    isDST,
    hasDST,
    standardOffset,
    dstOffset,
    formattedOffset,
    city,
    dstBadgeText: isDST ? `☀️ Daylight Saving (${formattedOffset})` : formattedOffset,
  };
}

export const WORLD_CITIES = [
  // --- SOUTHEAST ASIA ---
  { city: 'Kuala Lumpur', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', lat: 3.1390, lon: 101.6869, timezoneOffset: 8, tzName: 'UTC+8 (MYT)' },
  { city: 'George Town (Penang)', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', lat: 5.4141, lon: 100.3288, timezoneOffset: 8, tzName: 'UTC+8 (MYT)' },
  { city: 'Johor Bahru', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', lat: 1.4927, lon: 103.7414, timezoneOffset: 8, tzName: 'UTC+8 (MYT)' },
  { city: 'Kota Kinabalu', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', lat: 5.9804, lon: 116.0735, timezoneOffset: 8, tzName: 'UTC+8 (MYT)' },
  { city: 'Kuching', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', lat: 1.5533, lon: 110.3592, timezoneOffset: 8, tzName: 'UTC+8 (MYT)' },
  { city: 'Ipoh', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', lat: 4.5975, lon: 101.0901, timezoneOffset: 8, tzName: 'UTC+8 (MYT)' },
  { city: 'Malacca', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', lat: 2.1896, lon: 102.2501, timezoneOffset: 8, tzName: 'UTC+8 (MYT)' },
  { city: 'Singapore', country: 'Singapore', flag: '🇸🇬', region: 'Southeast Asia', lat: 1.3521, lon: 103.8198, timezoneOffset: 8, tzName: 'UTC+8 (SGT)' },
  { city: 'Jakarta', country: 'Indonesia', flag: '🇮🇩', region: 'Southeast Asia', lat: -6.2088, lon: 106.8456, timezoneOffset: 7, tzName: 'UTC+7 (WIB)' },
  { city: 'Bali (Denpasar)', country: 'Indonesia', flag: '🇮🇩', region: 'Southeast Asia', lat: -8.6705, lon: 115.2126, timezoneOffset: 8, tzName: 'UTC+8 (WITA)' },
  { city: 'Surabaya', country: 'Indonesia', flag: '🇮🇩', region: 'Southeast Asia', lat: -7.2575, lon: 112.7521, timezoneOffset: 7, tzName: 'UTC+7 (WIB)' },
  { city: 'Bandung', country: 'Indonesia', flag: '🇮🇩', region: 'Southeast Asia', lat: -6.9175, lon: 107.6191, timezoneOffset: 7, tzName: 'UTC+7 (WIB)' },
  { city: 'Medan', country: 'Indonesia', flag: '🇮🇩', region: 'Southeast Asia', lat: 3.5952, lon: 98.6722, timezoneOffset: 7, tzName: 'UTC+7 (WIB)' },
  { city: 'Yogyakarta', country: 'Indonesia', flag: '🇮🇩', region: 'Southeast Asia', lat: -7.7956, lon: 110.3695, timezoneOffset: 7, tzName: 'UTC+7 (WIB)' },
  { city: 'Bangkok', country: 'Thailand', flag: '🇹🇭', region: 'Southeast Asia', lat: 13.7563, lon: 100.5018, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Chiang Mai', country: 'Thailand', flag: '🇹🇭', region: 'Southeast Asia', lat: 18.7883, lon: 98.9853, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Phuket', country: 'Thailand', flag: '🇹🇭', region: 'Southeast Asia', lat: 7.8804, lon: 98.3923, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Manila', country: 'Philippines', flag: '🇵🇭', region: 'Southeast Asia', lat: 14.5995, lon: 120.9842, timezoneOffset: 8, tzName: 'UTC+8 (PHT)' },
  { city: 'Cebu City', country: 'Philippines', flag: '🇵🇭', region: 'Southeast Asia', lat: 10.3157, lon: 123.8854, timezoneOffset: 8, tzName: 'UTC+8 (PHT)' },
  { city: 'Davao City', country: 'Philippines', flag: '🇵🇭', region: 'Southeast Asia', lat: 7.1907, lon: 125.4553, timezoneOffset: 8, tzName: 'UTC+8 (PHT)' },
  { city: 'Hanoi', country: 'Vietnam', flag: '🇻🇳', region: 'Southeast Asia', lat: 21.0285, lon: 105.8542, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Ho Chi Minh City', country: 'Vietnam', flag: '🇻🇳', region: 'Southeast Asia', lat: 10.8231, lon: 106.6297, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Da Nang', country: 'Vietnam', flag: '🇻🇳', region: 'Southeast Asia', lat: 16.0544, lon: 108.2022, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Phnom Penh', country: 'Cambodia', flag: '🇰🇭', region: 'Southeast Asia', lat: 11.5564, lon: 104.9282, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Siem Reap', country: 'Cambodia', flag: '🇰🇭', region: 'Southeast Asia', lat: 13.3671, lon: 103.8448, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Vientiane', country: 'Laos', flag: '🇱🇦', region: 'Southeast Asia', lat: 17.9757, lon: 102.6331, timezoneOffset: 7, tzName: 'UTC+7 (ICT)' },
  { city: 'Yangon', country: 'Myanmar', flag: '🇲🇲', region: 'Southeast Asia', lat: 16.8661, lon: 96.1951, timezoneOffset: 6.5, tzName: 'UTC+6:30 (MMT)' },
  { city: 'Bandar Seri Begawan', country: 'Brunei', flag: '🇧🇳', region: 'Southeast Asia', lat: 4.9031, lon: 114.9398, timezoneOffset: 8, tzName: 'UTC+8 (BNT)' },

  // --- EAST ASIA ---
  { city: 'Tokyo', country: 'Japan', flag: '🇯🇵', region: 'East Asia', lat: 35.6762, lon: 139.6503, timezoneOffset: 9, tzName: 'UTC+9 (JST)' },
  { city: 'Osaka', country: 'Japan', flag: '🇯🇵', region: 'East Asia', lat: 34.6937, lon: 135.5023, timezoneOffset: 9, tzName: 'UTC+9 (JST)' },
  { city: 'Kyoto', country: 'Japan', flag: '🇯🇵', region: 'East Asia', lat: 35.0116, lon: 135.7681, timezoneOffset: 9, tzName: 'UTC+9 (JST)' },
  { city: 'Yokohama', country: 'Japan', flag: '🇯🇵', region: 'East Asia', lat: 35.4437, lon: 139.6380, timezoneOffset: 9, tzName: 'UTC+9 (JST)' },
  { city: 'Nagoya', country: 'Japan', flag: '🇯🇵', region: 'East Asia', lat: 35.1815, lon: 136.9066, timezoneOffset: 9, tzName: 'UTC+9 (JST)' },
  { city: 'Sapporo', country: 'Japan', flag: '🇯🇵', region: 'East Asia', lat: 43.0618, lon: 141.3545, timezoneOffset: 9, tzName: 'UTC+9 (JST)' },
  { city: 'Fukuoka', country: 'Japan', flag: '🇯🇵', region: 'East Asia', lat: 33.5904, lon: 130.4017, timezoneOffset: 9, tzName: 'UTC+9 (JST)' },
  { city: 'Seoul', country: 'South Korea', flag: '🇰🇷', region: 'East Asia', lat: 37.5665, lon: 126.9780, timezoneOffset: 9, tzName: 'UTC+9 (KST)' },
  { city: 'Busan', country: 'South Korea', flag: '🇰🇷', region: 'East Asia', lat: 35.1796, lon: 129.0756, timezoneOffset: 9, tzName: 'UTC+9 (KST)' },
  { city: 'Incheon', country: 'South Korea', flag: '🇰🇷', region: 'East Asia', lat: 37.4563, lon: 126.7052, timezoneOffset: 9, tzName: 'UTC+9 (KST)' },
  { city: 'Taipei', country: 'Taiwan', flag: '🇹🇼', region: 'East Asia', lat: 25.0330, lon: 121.5654, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Kaohsiung', country: 'Taiwan', flag: '🇹🇼', region: 'East Asia', lat: 22.6273, lon: 120.3014, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Taichung', country: 'Taiwan', flag: '🇹🇼', region: 'East Asia', lat: 24.1477, lon: 120.6736, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Hong Kong', country: 'Hong Kong', flag: '🇭🇰', region: 'East Asia', lat: 22.3193, lon: 114.1694, timezoneOffset: 8, tzName: 'UTC+8 (HKT)' },
  { city: 'Macau', country: 'Macau', flag: '🇲🇴', region: 'East Asia', lat: 22.1987, lon: 113.5439, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Beijing', country: 'China', flag: '🇨🇳', region: 'East Asia', lat: 39.9042, lon: 116.4074, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Shanghai', country: 'China', flag: '🇨🇳', region: 'East Asia', lat: 31.2304, lon: 121.4737, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Guangzhou', country: 'China', flag: '🇨🇳', region: 'East Asia', lat: 23.1291, lon: 113.2644, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Shenzhen', country: 'China', flag: '🇨🇳', region: 'East Asia', lat: 22.5431, lon: 114.0579, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Chengdu', country: 'China', flag: '🇨🇳', region: 'East Asia', lat: 30.5728, lon: 104.0668, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Hangzhou', country: 'China', flag: '🇨🇳', region: 'East Asia', lat: 30.2741, lon: 120.1551, timezoneOffset: 8, tzName: 'UTC+8 (CST)' },
  { city: 'Ulaanbaatar', country: 'Mongolia', flag: '🇲🇳', region: 'East Asia', lat: 47.9212, lon: 106.9186, timezoneOffset: 8, tzName: 'UTC+8 (ULAT)' },

  // --- SOUTH ASIA ---
  { city: 'Mumbai', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 19.0760, lon: 72.8777, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'New Delhi', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 28.6139, lon: 77.2090, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Bengaluru', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 12.9716, lon: 77.5946, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Hyderabad', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 17.3850, lon: 78.4867, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Chennai', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 13.0827, lon: 80.2707, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Kolkata', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 22.5726, lon: 88.3639, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Pune', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 18.5204, lon: 73.8567, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Ahmedabad', country: 'India', flag: '🇮🇳', region: 'South Asia', lat: 23.0225, lon: 72.5714, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Karachi', country: 'Pakistan', flag: '🇵🇰', region: 'South Asia', lat: 24.8607, lon: 67.0011, timezoneOffset: 5, tzName: 'UTC+5 (PKT)' },
  { city: 'Lahore', country: 'Pakistan', flag: '🇵🇰', region: 'South Asia', lat: 31.5497, lon: 74.3436, timezoneOffset: 5, tzName: 'UTC+5 (PKT)' },
  { city: 'Islamabad', country: 'Pakistan', flag: '🇵🇰', region: 'South Asia', lat: 33.6844, lon: 73.0479, timezoneOffset: 5, tzName: 'UTC+5 (PKT)' },
  { city: 'Dhaka', country: 'Bangladesh', flag: '🇧🇩', region: 'South Asia', lat: 23.8103, lon: 90.4125, timezoneOffset: 6, tzName: 'UTC+6 (BST)' },
  { city: 'Chittagong', country: 'Bangladesh', flag: '🇧🇩', region: 'South Asia', lat: 22.3569, lon: 91.7832, timezoneOffset: 6, tzName: 'UTC+6 (BST)' },
  { city: 'Colombo', country: 'Sri Lanka', flag: '🇱🇰', region: 'South Asia', lat: 6.9271, lon: 79.8612, timezoneOffset: 5.5, tzName: 'UTC+5:30 (IST)' },
  { city: 'Kathmandu', country: 'Nepal', flag: '🇳🇵', region: 'South Asia', lat: 27.7172, lon: 85.3240, timezoneOffset: 5.75, tzName: 'UTC+5:45 (NPT)' },
  { city: 'Malé', country: 'Maldives', flag: '🇲🇻', region: 'South Asia', lat: 4.1755, lon: 73.5093, timezoneOffset: 5, tzName: 'UTC+5 (MVT)' },

  // --- MIDDLE EAST & CENTRAL ASIA ---
  { city: 'Dubai', country: 'United Arab Emirates', flag: '🇦🇪', region: 'Middle East', lat: 25.2048, lon: 55.2708, timezoneOffset: 4, tzName: 'UTC+4 (GST)' },
  { city: 'Abu Dhabi', country: 'United Arab Emirates', flag: '🇦🇪', region: 'Middle East', lat: 24.4539, lon: 54.3773, timezoneOffset: 4, tzName: 'UTC+4 (GST)' },
  { city: 'Doha', country: 'Qatar', flag: '🇶🇦', region: 'Middle East', lat: 25.2854, lon: 51.5310, timezoneOffset: 3, tzName: 'UTC+3 (AST)' },
  { city: 'Riyadh', country: 'Saudi Arabia', flag: '🇸🇦', region: 'Middle East', lat: 24.7136, lon: 46.6753, timezoneOffset: 3, tzName: 'UTC+3 (AST)' },
  { city: 'Jeddah', country: 'Saudi Arabia', flag: '🇸🇦', region: 'Middle East', lat: 21.5433, lon: 39.1728, timezoneOffset: 3, tzName: 'UTC+3 (AST)' },
  { city: 'Kuwait City', country: 'Kuwait', flag: '🇰🇼', region: 'Middle East', lat: 29.3759, lon: 47.9774, timezoneOffset: 3, tzName: 'UTC+3 (AST)' },
  { city: 'Manama', country: 'Bahrain', flag: '🇧🇭', region: 'Middle East', lat: 26.2285, lon: 50.5860, timezoneOffset: 3, tzName: 'UTC+3 (AST)' },
  { city: 'Muscat', country: 'Oman', flag: '🇴🇲', region: 'Middle East', lat: 23.5880, lon: 58.3829, timezoneOffset: 4, tzName: 'UTC+4 (GST)' },
  { city: 'Istanbul', country: 'Turkey', flag: '🇹🇷', region: 'Middle East', lat: 41.0082, lon: 28.9784, timezoneOffset: 3, tzName: 'UTC+3 (TRT)' },
  { city: 'Ankara', country: 'Turkey', flag: '🇹🇷', region: 'Middle East', lat: 39.9334, lon: 32.8597, timezoneOffset: 3, tzName: 'UTC+3 (TRT)' },
  { city: 'Izmir', country: 'Turkey', flag: '🇹🇷', region: 'Middle East', lat: 38.4237, lon: 27.1428, timezoneOffset: 3, tzName: 'UTC+3 (TRT)' },
  { city: 'Tel Aviv', country: 'Israel', flag: '🇮🇱', region: 'Middle East', lat: 32.0853, lon: 34.7818, timezoneOffset: 2, tzName: 'UTC+2 (IST)' },
  { city: 'Jerusalem', country: 'Israel', flag: '🇮🇱', region: 'Middle East', lat: 31.7683, lon: 35.2137, timezoneOffset: 2, tzName: 'UTC+2 (IST)' },
  { city: 'Beirut', country: 'Lebanon', flag: '🇱🇧', region: 'Middle East', lat: 33.8938, lon: 35.5018, timezoneOffset: 2, tzName: 'UTC+2 (EET)' },
  { city: 'Amman', country: 'Jordan', flag: '🇯🇴', region: 'Middle East', lat: 31.9454, lon: 35.9284, timezoneOffset: 3, tzName: 'UTC+3 (AST)' },
  { city: 'Tashkent', country: 'Uzbekistan', flag: '🇺🇿', region: 'Central Asia', lat: 41.2995, lon: 69.2401, timezoneOffset: 5, tzName: 'UTC+5 (UZT)' },
  { city: 'Almaty', country: 'Kazakhstan', flag: '🇰🇿', region: 'Central Asia', lat: 43.2220, lon: 76.8512, timezoneOffset: 5, tzName: 'UTC+5 (ALMT)' },

  // --- EUROPE ---
  { city: 'London', country: 'United Kingdom', flag: '🇬🇧', region: 'Europe', lat: 51.5074, lon: -0.1278, timezoneOffset: 0, tzName: 'UTC+0 (GMT/BST)' },
  { city: 'Manchester', country: 'United Kingdom', flag: '🇬🇧', region: 'Europe', lat: 53.4808, lon: -2.2426, timezoneOffset: 0, tzName: 'UTC+0 (GMT/BST)' },
  { city: 'Edinburgh', country: 'United Kingdom', flag: '🇬🇧', region: 'Europe', lat: 55.9533, lon: -3.1883, timezoneOffset: 0, tzName: 'UTC+0 (GMT/BST)' },
  { city: 'Birmingham', country: 'United Kingdom', flag: '🇬🇧', region: 'Europe', lat: 52.4862, lon: -1.8904, timezoneOffset: 0, tzName: 'UTC+0 (GMT/BST)' },
  { city: 'Dublin', country: 'Ireland', flag: '🇮🇪', region: 'Europe', lat: 53.3498, lon: -6.2603, timezoneOffset: 0, tzName: 'UTC+0 (IST)' },
  { city: 'Paris', country: 'France', flag: '🇫🇷', region: 'Europe', lat: 48.8566, lon: 2.3522, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Lyon', country: 'France', flag: '🇫🇷', region: 'Europe', lat: 45.7640, lon: 4.8357, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Nice', country: 'France', flag: '🇫🇷', region: 'Europe', lat: 43.7102, lon: 7.2620, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Berlin', country: 'Germany', flag: '🇩🇪', region: 'Europe', lat: 52.5200, lon: 13.4050, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Munich', country: 'Germany', flag: '🇩🇪', region: 'Europe', lat: 48.1351, lon: 11.5820, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Frankfurt', country: 'Germany', flag: '🇩🇪', region: 'Europe', lat: 50.1109, lon: 8.6821, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Hamburg', country: 'Germany', flag: '🇩🇪', region: 'Europe', lat: 53.5511, lon: 9.9937, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Amsterdam', country: 'Netherlands', flag: '🇳🇱', region: 'Europe', lat: 52.3676, lon: 4.9041, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Rotterdam', country: 'Netherlands', flag: '🇳🇱', region: 'Europe', lat: 51.9244, lon: 4.4777, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Brussels', country: 'Belgium', flag: '🇧🇪', region: 'Europe', lat: 50.8503, lon: 4.3517, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Zurich', country: 'Switzerland', flag: '🇨🇭', region: 'Europe', lat: 47.3769, lon: 8.5417, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Geneva', country: 'Switzerland', flag: '🇨🇭', region: 'Europe', lat: 46.2044, lon: 6.1432, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Vienna', country: 'Austria', flag: '🇦🇹', region: 'Europe', lat: 48.2082, lon: 16.3738, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Rome', country: 'Italy', flag: '🇮🇹', region: 'Europe', lat: 41.9028, lon: 12.4964, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Milan', country: 'Italy', flag: '🇮🇹', region: 'Europe', lat: 45.4642, lon: 9.1900, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Florence', country: 'Italy', flag: '🇮🇹', region: 'Europe', lat: 43.7696, lon: 11.2558, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Venice', country: 'Italy', flag: '🇮🇹', region: 'Europe', lat: 45.4408, lon: 12.3155, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Madrid', country: 'Spain', flag: '🇪🇸', region: 'Europe', lat: 40.4168, lon: -3.7038, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Barcelona', country: 'Spain', flag: '🇪🇸', region: 'Europe', lat: 41.3879, lon: 2.1699, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Valencia', country: 'Spain', flag: '🇪🇸', region: 'Europe', lat: 39.4699, lon: -0.3763, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Lisbon', country: 'Portugal', flag: '🇵🇹', region: 'Europe', lat: 38.7223, lon: -9.1393, timezoneOffset: 0, tzName: 'UTC+0 (WET)' },
  { city: 'Porto', country: 'Portugal', flag: '🇵🇹', region: 'Europe', lat: 41.1579, lon: -8.6291, timezoneOffset: 0, tzName: 'UTC+0 (WET)' },
  { city: 'Athens', country: 'Greece', flag: '🇬🇷', region: 'Europe', lat: 37.9838, lon: 23.7275, timezoneOffset: 2, tzName: 'UTC+2 (EET)' },
  { city: 'Stockholm', country: 'Sweden', flag: '🇸🇪', region: 'Europe', lat: 59.3293, lon: 18.0686, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Oslo', country: 'Norway', flag: '🇳🇴', region: 'Europe', lat: 59.9139, lon: 10.7522, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Copenhagen', country: 'Denmark', flag: '🇩🇰', region: 'Europe', lat: 55.6761, lon: 12.5683, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Helsinki', country: 'Finland', flag: '🇫🇮', region: 'Europe', lat: 60.1699, lon: 24.9384, timezoneOffset: 2, tzName: 'UTC+2 (EET)' },
  { city: 'Reykjavik', country: 'Iceland', flag: '🇮🇸', region: 'Europe', lat: 64.1466, lon: -21.9426, timezoneOffset: 0, tzName: 'UTC+0 (GMT)' },
  { city: 'Warsaw', country: 'Poland', flag: '🇵🇱', region: 'Europe', lat: 52.2297, lon: 21.0122, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Prague', country: 'Czech Republic', flag: '🇨🇿', region: 'Europe', lat: 50.0755, lon: 14.4378, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Budapest', country: 'Hungary', flag: '🇭🇺', region: 'Europe', lat: 47.4979, lon: 19.0402, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Bucharest', country: 'Romania', flag: '🇷🇴', region: 'Europe', lat: 44.4268, lon: 26.1025, timezoneOffset: 2, tzName: 'UTC+2 (EET)' },
  { city: 'Zagreb', country: 'Croatia', flag: '🇭🇷', region: 'Europe', lat: 45.8150, lon: 15.9819, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Belgrade', country: 'Serbia', flag: '🇷🇸', region: 'Europe', lat: 44.7866, lon: 20.4489, timezoneOffset: 1, tzName: 'UTC+1 (CET)' },
  { city: 'Kyiv', country: 'Ukraine', flag: '🇺🇦', region: 'Europe', lat: 50.4501, lon: 30.5234, timezoneOffset: 2, tzName: 'UTC+2 (EET)' },

  // --- NORTH AMERICA ---
  { city: 'New York City', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 40.7128, lon: -74.0060, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Los Angeles', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 34.0522, lon: -118.2437, timezoneOffset: -8, tzName: 'UTC-8 (PST)' },
  { city: 'San Francisco', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 37.7749, lon: -122.4194, timezoneOffset: -8, tzName: 'UTC-8 (PST)' },
  { city: 'Chicago', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 41.8781, lon: -87.6298, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Seattle', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 47.6062, lon: -122.3321, timezoneOffset: -8, tzName: 'UTC-8 (PST)' },
  { city: 'Boston', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 42.3601, lon: -71.0589, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Miami', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 25.7617, lon: -80.1918, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Austin', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 30.2672, lon: -97.7431, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Houston', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 29.7604, lon: -95.3698, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Dallas', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 32.7767, lon: -96.7970, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Denver', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 39.7392, lon: -104.9903, timezoneOffset: -7, tzName: 'UTC-7 (MST)' },
  { city: 'Atlanta', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 33.7490, lon: -84.3880, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Washington D.C.', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 38.9072, lon: -77.0369, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'San Diego', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 32.7157, lon: -117.1611, timezoneOffset: -8, tzName: 'UTC-8 (PST)' },
  { city: 'Las Vegas', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 36.1699, lon: -115.1398, timezoneOffset: -8, tzName: 'UTC-8 (PST)' },
  { city: 'Honolulu', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 21.3069, lon: -157.8583, timezoneOffset: -10, tzName: 'UTC-10 (HST)' },
  { city: 'Anchorage', country: 'United States', flag: '🇺🇸', region: 'North America', lat: 61.2181, lon: -149.9003, timezoneOffset: -9, tzName: 'UTC-9 (AKST)' },
  { city: 'Vancouver', country: 'Canada', flag: '🇨🇦', region: 'North America', lat: 49.2827, lon: -123.1207, timezoneOffset: -8, tzName: 'UTC-8 (PST)' },
  { city: 'Toronto', country: 'Canada', flag: '🇨🇦', region: 'North America', lat: 43.6532, lon: -79.3832, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Montreal', country: 'Canada', flag: '🇨🇦', region: 'North America', lat: 45.5017, lon: -73.5673, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Calgary', country: 'Canada', flag: '🇨🇦', region: 'North America', lat: 51.0447, lon: -114.0719, timezoneOffset: -7, tzName: 'UTC-7 (MST)' },
  { city: 'Ottawa', country: 'Canada', flag: '🇨🇦', region: 'North America', lat: 45.4215, lon: -75.6972, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Edmonton', country: 'Canada', flag: '🇨🇦', region: 'North America', lat: 53.5461, lon: -113.4938, timezoneOffset: -7, tzName: 'UTC-7 (MST)' },
  { city: 'Mexico City', country: 'Mexico', flag: '🇲🇽', region: 'North America', lat: 19.4326, lon: -99.1332, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Guadalajara', country: 'Mexico', flag: '🇲🇽', region: 'North America', lat: 20.6597, lon: -103.3496, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Monterrey', country: 'Mexico', flag: '🇲🇽', region: 'North America', lat: 25.6866, lon: -100.3161, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Cancun', country: 'Mexico', flag: '🇲🇽', region: 'North America', lat: 21.1619, lon: -86.8515, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },

  // --- CENTRAL AMERICA & CARIBBEAN ---
  { city: 'San Jose', country: 'Costa Rica', flag: '🇨🇷', region: 'Central America', lat: 9.9281, lon: -84.0907, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'Panama City', country: 'Panama', flag: '🇵🇦', region: 'Central America', lat: 8.9824, lon: -79.5199, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },
  { city: 'Guatemala City', country: 'Guatemala', flag: '🇬🇹', region: 'Central America', lat: 14.6349, lon: -90.5069, timezoneOffset: -6, tzName: 'UTC-6 (CST)' },
  { city: 'San Juan', country: 'Puerto Rico', flag: '🇵🇷', region: 'Caribbean', lat: 18.4655, lon: -66.1057, timezoneOffset: -4, tzName: 'UTC-4 (AST)' },
  { city: 'Santo Domingo', country: 'Dominican Republic', flag: '🇩🇴', region: 'Caribbean', lat: 18.4861, lon: -69.9312, timezoneOffset: -4, tzName: 'UTC-4 (AST)' },
  { city: 'Havana', country: 'Cuba', flag: '🇨🇺', region: 'Caribbean', lat: 23.1136, lon: -82.3666, timezoneOffset: -5, tzName: 'UTC-5 (CST)' },
  { city: 'Kingston', country: 'Jamaica', flag: '🇯🇲', region: 'Caribbean', lat: 17.9712, lon: -76.7936, timezoneOffset: -5, tzName: 'UTC-5 (EST)' },

  // --- SOUTH AMERICA ---
  { city: 'Sao Paulo', country: 'Brazil', flag: '🇧🇷', region: 'South America', lat: -23.5505, lon: -46.6333, timezoneOffset: -3, tzName: 'UTC-3 (BRT)' },
  { city: 'Rio de Janeiro', country: 'Brazil', flag: '🇧🇷', region: 'South America', lat: -22.9068, lon: -43.1729, timezoneOffset: -3, tzName: 'UTC-3 (BRT)' },
  { city: 'Brasilia', country: 'Brazil', flag: '🇧🇷', region: 'South America', lat: -15.8267, lon: -47.9218, timezoneOffset: -3, tzName: 'UTC-3 (BRT)' },
  { city: 'Buenos Aires', country: 'Argentina', flag: '🇦🇷', region: 'South America', lat: -34.6037, lon: -58.3816, timezoneOffset: -3, tzName: 'UTC-3 (ART)' },
  { city: 'Santiago', country: 'Chile', flag: '🇨🇱', region: 'South America', lat: -33.4489, lon: -70.6693, timezoneOffset: -3, tzName: 'UTC-3 (CLT)' },
  { city: 'Bogota', country: 'Colombia', flag: '🇨🇴', region: 'South America', lat: 4.7110, lon: -74.0721, timezoneOffset: -5, tzName: 'UTC-5 (COT)' },
  { city: 'Medellin', country: 'Colombia', flag: '🇨🇴', region: 'South America', lat: 6.2442, lon: -75.5812, timezoneOffset: -5, tzName: 'UTC-5 (COT)' },
  { city: 'Lima', country: 'Peru', flag: '🇵🇪', region: 'South America', lat: -12.0464, lon: -77.0428, timezoneOffset: -5, tzName: 'UTC-5 (PET)' },
  { city: 'Quito', country: 'Ecuador', flag: '🇪🇨', region: 'South America', lat: -0.1807, lon: -78.4678, timezoneOffset: -5, tzName: 'UTC-5 (ECT)' },
  { city: 'Montevideo', country: 'Uruguay', flag: '🇺🇾', region: 'South America', lat: -34.9011, lon: -56.1645, timezoneOffset: -3, tzName: 'UTC-3 (UYT)' },
  { city: 'Caracas', country: 'Venezuela', flag: '🇻🇪', region: 'South America', lat: 10.4806, lon: -66.9036, timezoneOffset: -4, tzName: 'UTC-4 (VET)' },

  // --- OCEANIA & PACIFIC ---
  { city: 'Sydney', country: 'Australia', flag: '🇦🇺', region: 'Oceania', lat: -33.8688, lon: 151.2093, timezoneOffset: 10, timeZone: 'Australia/Sydney', tzName: 'UTC+10 (AEST)' },
  { city: 'Melbourne', country: 'Australia', flag: '🇦🇺', region: 'Oceania', lat: -37.8136, lon: 144.9631, timezoneOffset: 10, timeZone: 'Australia/Melbourne', tzName: 'UTC+10 (AEST)' },
  { city: 'Brisbane', country: 'Australia', flag: '🇦🇺', region: 'Oceania', lat: -27.4698, lon: 153.0251, timezoneOffset: 10, timeZone: 'Australia/Brisbane', tzName: 'UTC+10 (AEST)' },
  { city: 'Perth', country: 'Australia', flag: '🇦🇺', region: 'Oceania', lat: -31.9505, lon: 115.8605, timezoneOffset: 8, timeZone: 'Australia/Perth', tzName: 'UTC+8 (AWST)' },
  { city: 'Adelaide', country: 'Australia', flag: '🇦🇺', region: 'Oceania', lat: -34.9285, lon: 138.6007, timezoneOffset: 9.5, timeZone: 'Australia/Adelaide', tzName: 'UTC+9:30 (ACST)' },
  { city: 'Auckland', country: 'New Zealand', flag: '🇳🇿', region: 'Oceania', lat: -36.8485, lon: 174.7633, timezoneOffset: 12, timeZone: 'Pacific/Auckland', tzName: 'UTC+12 (NZST)' },
  { city: 'Wellington', country: 'New Zealand', flag: '🇳🇿', region: 'Oceania', lat: -41.2865, lon: 174.7762, timezoneOffset: 12, timeZone: 'Pacific/Auckland', tzName: 'UTC+12 (NZST)' },
  { city: 'Christchurch', country: 'New Zealand', flag: '🇳🇿', region: 'Oceania', lat: -43.5321, lon: 172.6362, timezoneOffset: 12, timeZone: 'Pacific/Auckland', tzName: 'UTC+12 (NZST)' },
  { city: 'Suva', country: 'Fiji', flag: '🇫🇯', region: 'Oceania', lat: -18.1248, lon: 178.4501, timezoneOffset: 12, tzName: 'UTC+12 (FJT)' },
  { city: 'Port Moresby', country: 'Papua New Guinea', flag: '🇵🇬', region: 'Oceania', lat: -9.4438, lon: 147.1803, timezoneOffset: 10, tzName: 'UTC+10 (PGT)' },

  // --- AFRICA ---
  { city: 'Cairo', country: 'Egypt', flag: '🇪🇬', region: 'Africa', lat: 30.0444, lon: 31.2357, timezoneOffset: 2, tzName: 'UTC+2 (EET)' },
  { city: 'Johannesburg', country: 'South Africa', flag: '🇿🇦', region: 'Africa', lat: -26.2041, lon: 28.0473, timezoneOffset: 2, tzName: 'UTC+2 (SAST)' },
  { city: 'Cape Town', country: 'South Africa', flag: '🇿🇦', region: 'Africa', lat: -33.9249, lon: 18.4241, timezoneOffset: 2, tzName: 'UTC+2 (SAST)' },
  { city: 'Nairobi', country: 'Kenya', flag: '🇰🇪', region: 'Africa', lat: -1.2921, lon: 36.8219, timezoneOffset: 3, tzName: 'UTC+3 (EAT)' },
  { city: 'Lagos', country: 'Nigeria', flag: '🇳🇬', region: 'Africa', lat: 6.5244, lon: 3.3792, timezoneOffset: 1, tzName: 'UTC+1 (WAT)' },
  { city: 'Accra', country: 'Ghana', flag: '🇬🇭', region: 'Africa', lat: 5.6037, lon: -0.1870, timezoneOffset: 0, tzName: 'UTC+0 (GMT)' },
  { city: 'Casablanca', country: 'Morocco', flag: '🇲🇦', region: 'Africa', lat: 33.5731, lon: -7.5898, timezoneOffset: 1, tzName: 'UTC+1 (WET)' },
  { city: 'Addis Ababa', country: 'Ethiopia', flag: '🇪🇹', region: 'Africa', lat: 9.0300, lon: 38.7400, timezoneOffset: 3, tzName: 'UTC+3 (EAT)' },
  { city: 'Dar es Salaam', country: 'Tanzania', flag: '🇹🇿', region: 'Africa', lat: -6.7924, lon: 39.2083, timezoneOffset: 3, tzName: 'UTC+3 (EAT)' },
  { city: 'Kigali', country: 'Rwanda', flag: '🇷🇼', region: 'Africa', lat: -1.9441, lon: 30.0619, timezoneOffset: 2, tzName: 'UTC+2 (CAT)' },
  { city: 'Port Louis', country: 'Mauritius', flag: '🇲🇺', region: 'Africa', lat: -20.1609, lon: 57.5012, timezoneOffset: 4, tzName: 'UTC+4 (MUT)' },
];

export const REGIONS = [
  'All',
  'Southeast Asia',
  'East Asia',
  'South Asia',
  'Middle East',
  'Europe',
  'North America',
  'South America',
  'Oceania',
  'Africa'
];

/**
 * Searches the database by city, country, region or keyword.
 */
export function searchWorldCities(query = '', selectedRegion = 'All') {
  const cleanQ = query.replace(/[,\-_/]/g, ' ').trim().toLowerCase();
  
  return WORLD_CITIES.filter((item) => {
    const matchesRegion = selectedRegion === 'All' || item.region === selectedRegion;
    if (!matchesRegion) return false;

    if (!cleanQ) return true;

    const searchWords = cleanQ.split(/\s+/).filter(Boolean);
    const fullStr = `${item.city} ${item.country} ${item.region} ${item.tzName}`.toLowerCase();
    return searchWords.every((word) => fullStr.includes(word));
  });
}

/**
 * Finds exact or closest city entry to derive coordinates, IANA timezone & live DST-aware offset
 */
export function findCityDetails(cityName) {
  if (!cityName) return null;
  const clean = cityName.trim().toLowerCase();

  const matched = WORLD_CITIES.find(
    (c) =>
      `${c.city}, ${c.country}`.toLowerCase() === clean ||
      c.city.toLowerCase() === clean ||
      clean.startsWith(c.city.toLowerCase()) ||
      clean.includes(c.city.toLowerCase())
  );

  if (!matched) {
    const inferredTz = resolveIANATimezone(cityName);
    return {
      city: cityName,
      country: '',
      lat: 0,
      lon: 0,
      timeZone: inferredTz,
      timezoneOffset: getDSTAwareOffset(null, cityName),
      tzName: inferredTz || 'Local Time',
      flag: '📍'
    };
  }

  const resolvedTz = matched.timeZone || resolveIANATimezone(matched.city, matched.country);
  const liveOffset = getDSTAwareOffset(matched.timezoneOffset, matched.city, new Date(), resolvedTz);

  return {
    ...matched,
    timeZone: resolvedTz,
    liveOffset,
    timezoneOffset: liveOffset
  };
}

/** The best guess at where this device is, from its own clock settings. */
export function guessHomeCity() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timezoneOffset = -(new Date().getTimezoneOffset() / 60);
  const c = WORLD_CITIES.find((x) => resolveIANATimezone(x.city, x.country) === timeZone);
  if (!c) return { city: (timeZone || '').split('/').pop().replace(/_/g, ' ') || 'My city', timeZone, timezoneOffset };
  return { city: `${c.city}, ${c.country}`, latitude: c.lat, longitude: c.lon, timeZone, timezoneOffset };
}
