import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Search, ChevronDown, Check, Globe, Navigation, X } from 'lucide-react';
import { WORLD_CITIES, REGIONS, searchWorldCities, findCityDetails, getDSTAwareOffset, getTimezoneDetails, resolveIANATimezone } from '../utils/worldCities';
import { detectUserLocation } from '../utils/locationHelper';
import { playPopSound, playCelebrateSound } from '../utils/soundEffects';
import RiseMotionInput from './RiseMotionInput';

export default function CityTimezonePicker({
  value = '',
  onChange,
  placeholder = 'Search city or country (e.g. Kuala Lumpur, Tokyo, London...)',
  showLabel = true,
  label = 'Your City & Timezone',
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(value || '');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [detectingGps, setDetectingGps] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setSearchQuery(value || '');
  }, [value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCities = searchWorldCities(searchQuery, selectedRegion);

  const handleSelectCity = (cityObj) => {
    playPopSound();
    const formatted = `${cityObj.city}, ${cityObj.country}`;
    setSearchQuery(formatted);
    setIsOpen(false);

    const tz = cityObj.timeZone || resolveIANATimezone(cityObj.city, cityObj.country);
    const liveOffset = getDSTAwareOffset(cityObj.timezoneOffset, cityObj.city, new Date(), tz);

    if (onChange) {
      onChange({
        city: formatted,
        cityName: cityObj.city,
        country: cityObj.country,
        latitude: cityObj.lat,
        longitude: cityObj.lon,
        timeZone: tz,
        timezoneOffset: liveOffset,
        tzName: cityObj.tzName,
        flag: cityObj.flag,
      });
    }
  };

  const handleCustomCityConfirm = () => {
    if (!searchQuery.trim()) return;
    playPopSound();
    setIsOpen(false);

    // Try finding close match or fallback
    const matched = findCityDetails(searchQuery);
    const tz = matched?.timeZone || resolveIANATimezone(searchQuery);
    const liveOffset = getDSTAwareOffset(matched?.timezoneOffset, searchQuery, new Date(), tz);

    if (onChange) {
      onChange({
        city: searchQuery.trim(),
        cityName: searchQuery.trim(),
        country: matched?.country || '',
        latitude: matched?.lat || 0,
        longitude: matched?.lon || 0,
        timeZone: tz,
        timezoneOffset: liveOffset,
        tzName: matched?.tzName || '',
        flag: matched?.flag || '📍',
      });
    }
  };

  const handleGpsDetect = async (e) => {
    e.stopPropagation();
    playPopSound();
    setDetectingGps(true);

    try {
      const res = await detectUserLocation();
      playCelebrateSound();
      setSearchQuery(res.city);
      setIsOpen(false);

      const tz = res.timeZone || resolveIANATimezone(res.city);
      const liveOffset = getDSTAwareOffset(res.timezoneOffset, res.city, new Date(), tz);

      if (onChange) {
        onChange({
          city: res.city,
          latitude: res.latitude,
          longitude: res.longitude,
          timeZone: tz,
          timezoneOffset: liveOffset,
          flag: '📍',
        });
      }
    } catch (err) {
      const fb = err?.fallback;
      if (fb?.city) {
        setSearchQuery(fb.city);
        const tz = fb.timeZone || resolveIANATimezone(fb.city);
        const liveOffset = getDSTAwareOffset(fb.timezoneOffset, fb.city, new Date(), tz);
        if (onChange) onChange({ ...fb, timeZone: tz, timezoneOffset: liveOffset });
      }
    } finally {
      setDetectingGps(false);
    }
  };

  const activeCityDetails = findCityDetails(searchQuery);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {showLabel && (
        <label
          style={{
            fontSize: '0.825rem',
            fontWeight: 600,
            color: 'var(--text-main)',
            display: 'block',
            marginBottom: '0.35rem',
          }}
        >
          {label}
        </label>
      )}

      {/* Main Input Field */}
      <div
        onClick={() => {
          if (!disabled) {
            setIsOpen(true);
            inputRef.current?.focus();
          }
        }}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          backgroundColor: 'var(--bg-card, #FFFFFF)',
          borderRadius: '999px',
          border: isOpen ? '2px solid var(--primary, #A8B9A0)' : '1.5px solid var(--border-subtle, #232B2B)',
          boxShadow: isOpen ? '0 0 0 3px rgba(168, 185, 160, 0.2)' : 'none',
          transition: 'all 0.18s ease',
          padding: '0.15rem 0.45rem',
          cursor: 'text',
        }}
      >
        <div style={{ padding: '0 0.4rem 0 0.55rem', display: 'flex', alignItems: 'center', color: '#64748B' }}>
          {activeCityDetails?.flag ? (
            <span style={{ fontSize: '1.1rem', marginRight: '0.1rem' }}>{activeCityDetails.flag}</span>
          ) : (
            <MapPin size={17} color="var(--primary-dark, #34445C)" />
          )}
        </div>

        <RiseMotionInput
          ref={inputRef}
          type="text"
          value={searchQuery}
          disabled={disabled}
          placeholder={placeholder}
          containerStyle={{ flex: 1 }}
          onFocus={() => {
            setIsOpen(true);
            inputRef.current?.select();
          }}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsOpen(true);
            if (onChange) {
              const matched = findCityDetails(e.target.value);
              onChange({
                city: e.target.value,
                latitude: matched?.lat,
                longitude: matched?.lon,
                timezoneOffset: matched?.timezoneOffset,
              });
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (filteredCities.length > 0) {
                handleSelectCity(filteredCities[0]);
              } else {
                handleCustomCityConfirm();
              }
            } else if (e.key === 'Escape') {
              setIsOpen(false);
            }
          }}
          style={{
            width: '100%',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            padding: '0.55rem 0.2rem',
            fontSize: '0.9rem',
            color: 'var(--text-main)',
            fontWeight: 500,
          }}
        />

        {/* Action icons right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', paddingRight: '0.35rem' }}>
          {searchQuery && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSearchQuery('');
                if (onChange) onChange({ city: '', timezoneOffset: 0 });
                inputRef.current?.focus();
              }}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                padding: '0.2rem',
                color: '#94A3B8',
                display: 'flex',
                alignItems: 'center',
              }}
              title="Clear text"
            >
              <X size={14} />
            </button>
          )}

          {/* GPS Quick Detect Button */}
          <button
            type="button"
            onClick={handleGpsDetect}
            disabled={detectingGps}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              backgroundColor: 'var(--primary-light, #EFF5ED)',
              color: 'var(--primary-dark, #293E33)',
              border: '1px solid var(--border-subtle, #A8B9A0)',
              borderRadius: '999px',
              padding: '0.25rem 0.55rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
            title="Auto-detect using GPS"
          >
            <Navigation size={11} className={detectingGps ? 'animate-spin' : ''} />
            <span>{detectingGps ? 'Locating...' : 'GPS'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(!isOpen);
            }}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              padding: '0.2rem',
              color: '#64748B',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <ChevronDown size={16} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
          </button>
        </div>
      </div>

      {/* DROPDOWN POPUP */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            backgroundColor: 'var(--bg-card, #FFFFFF)',
            border: '2px solid var(--border-subtle, #232B2B)',
            borderRadius: '16px',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.14)',
            zIndex: 1000,
            overflow: 'hidden',
            maxHeight: '360px',
            display: 'flex',
            flexDirection: 'column',
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          {/* Header & Region Filter Tabs */}
          <div
            style={{
              padding: '0.55rem 0.75rem',
              borderBottom: '1px solid var(--border-subtle, #E2E8F0)',
              backgroundColor: 'var(--bg-card-subtle, #FAF7F2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Select City Around The World ({WORLD_CITIES.length}+ cities)
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--primary-dark)', fontWeight: 600 }}>
                {filteredCities.length} found
              </span>
            </div>

            {/* Region pills */}
            <div
              className="scroll-pills-row"
              style={{
                display: 'flex',
                gap: '0.35rem',
                overflowX: 'auto',
                paddingBottom: '0.2rem',
              }}
            >
              {REGIONS.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedRegion(reg);
                    playPopSound();
                  }}
                  style={{
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: selectedRegion === reg ? 700 : 500,
                    backgroundColor: selectedRegion === reg ? 'var(--primary, #A8B9A0)' : 'transparent',
                    color: selectedRegion === reg ? '#FFFFFF' : 'var(--text-muted)',
                    border: selectedRegion === reg ? '1px solid var(--primary-dark)' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>

          {/* City List Items */}
          <div style={{ overflowY: 'auto', flex: 1, padding: '0.35rem 0' }}>
            {filteredCities.length > 0 ? (
              filteredCities.map((item) => {
                const isSelected = searchQuery.toLowerCase().includes(item.city.toLowerCase());

                return (
                  <div
                    key={`${item.city}-${item.country}`}
                    onClick={() => handleSelectCity(item)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectCity(item);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.55rem 0.85rem',
                      cursor: 'pointer',
                      borderBottom: '1px solid rgba(0,0,0,0.03)',
                      backgroundColor: isSelected ? 'var(--primary-light, #EFF5ED)' : 'transparent',
                      transition: 'background-color 0.12s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--bg-card-subtle, #F8F6F0)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <span style={{ fontSize: '1.25rem' }}>{item.flag}</span>
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          {item.city}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {item.country} • {item.region}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      {(() => {
                        const itemDetails = getTimezoneDetails(item);
                        return (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              backgroundColor: itemDetails.isDST ? '#FEF3C7' : '#F1F5F9',
                              color: itemDetails.isDST ? '#B45309' : '#475569',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '6px',
                              border: itemDetails.isDST ? '1px solid #FCD34D' : '1px solid #E2E8F0',
                            }}
                          >
                            {itemDetails.isDST ? `${itemDetails.formattedOffset} (DST)` : item.tzName}
                          </span>
                        );
                      })()}
                      {isSelected && <Check size={16} color="var(--primary-dark)" strokeWidth={2.5} />}
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ padding: '1.25rem', textAlign: 'center' }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.65rem' }}>
                  No exact match found for "<strong>{searchQuery}</strong>".
                </p>
                <button
                  type="button"
                  onClick={handleCustomCityConfirm}
                  className="btn-outline"
                  style={{
                    fontSize: '0.8rem',
                    padding: '0.35rem 0.85rem',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <Globe size={13} />
                  <span>Use custom city: "{searchQuery}"</span>
                </button>
              </div>
            )}
          </div>

          {/* Footer quick help */}
          <div
            style={{
              padding: '0.45rem 0.75rem',
              borderTop: '1px solid var(--border-subtle, #E2E8F0)',
              backgroundColor: 'var(--bg-card-subtle, #FAF7F2)',
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>Select any world capital or major city to sync timezones automatically</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              style={{
                border: 'none',
                background: 'transparent',
                fontWeight: 600,
                color: 'var(--primary-dark)',
                cursor: 'pointer',
                fontSize: '0.75rem',
              }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
