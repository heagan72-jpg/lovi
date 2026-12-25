/**
 * Helper to request user geolocation and determine city and distance
 */

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export async function detectUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let city = '';
        let country = '';

        try {
          // Reverse geocoding via OpenStreetMap free reverse API
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`,
            {
              headers: {
                'Accept-Language': 'en',
              },
            }
          );
          if (response.ok) {
            const data = await response.json();
            const addr = data.address || {};
            city = addr.city || addr.town || addr.village || addr.county || addr.state || 'Your City';
            country = addr.country || '';
          }
        } catch (e) {
          console.warn('Reverse geocoding failed, falling back to timezone:', e);
        }

        let detectedTz = null;
        try {
          detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        } catch (e) {}

        // Fallback to Intl timezone if geocoding didn't get a city name
        if (!city || city === 'Your City') {
          if (detectedTz) {
            const parts = detectedTz.split('/');
            city = parts[parts.length - 1].replace('_', ' ');
          } else {
            city = 'Your City';
          }
        }

        const timezoneOffset = -new Date().getTimezoneOffset() / 60;

        resolve({
          latitude,
          longitude,
          city: country ? `${city}, ${country}` : city,
          timeZone: detectedTz,
          timezoneOffset,
        });
      },
      (error) => {
        // Fallback to timezone if user denies browser permission
        const timezoneOffset = -new Date().getTimezoneOffset() / 60;
        let city = 'Your City';
        let detectedTz = null;
        try {
          detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          const parts = detectedTz.split('/');
          city = parts[parts.length - 1].replace('_', ' ');
        } catch (e) {}

        reject({
          error,
          fallback: {
            latitude: 49.2827,
            longitude: -123.1207,
            city,
            timeZone: detectedTz,
            timezoneOffset,
          },
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}
