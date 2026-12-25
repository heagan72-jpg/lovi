import React, { useRef, useState } from 'react';
import { X, RotateCw, Trash2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { playPopSound, playPokeSound } from '../utils/soundEffects';
import RoomFloorPlan from './RoomFloorPlan';
import { fixedFurniture, freeSpot, putItem, settle, turned } from '../utils/roomLayout';
import '../styles/settings.css';
import '../styles/room-editor.css';

const DECORATION_CATALOG = [
  {
    type: 'tv_retro',
    name: 'Old wooden TV',
    category: 'TV & Media',
    icon: '📺',
    defaultX: -2.2,
    defaultZ: -0.4,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Antennas */}
        <line x1="46" y1="22" x2="30" y2="7" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="29" cy="6" r="2.5" fill="#D4AF37" />
        <line x1="54" y1="22" x2="70" y2="7" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="71" cy="6" r="2.5" fill="#D4AF37" />
        {/* Antenna Base */}
        <ellipse cx="50" cy="22" rx="6" ry="2.5" fill="#232B2B" />

        {/* Mid-century Splayed Wooden Legs */}
        <line x1="28" y1="64" x2="22" y2="75" stroke="#5D381E" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="23" y1="73" x2="22" y2="75" stroke="#D4AF37" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="72" y1="64" x2="78" y2="75" stroke="#5D381E" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="77" y1="73" x2="78" y2="75" stroke="#D4AF37" strokeWidth="3.5" strokeLinecap="round" />

        {/* Retro Wood Cabinet */}
        <rect x="18" y="22" width="64" height="42" rx="4" fill="#6E4225" stroke="#232B2B" strokeWidth="2" />
        <rect x="16" y="21" width="68" height="4" rx="1.5" fill="#885230" stroke="#232B2B" strokeWidth="1.2" />

        {/* CRT Screen Inset */}
        <rect x="22" y="27" width="41" height="31" rx="4" fill="#0F172A" stroke="#232B2B" strokeWidth="1.5" />
        {/* Scanlines / Equalizer preview */}
        <path d="M 26 48 L 30 42 L 34 50 L 38 36 L 42 46 L 46 39 L 50 49 L 54 44 L 58 52" fill="none" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="28" cy="33" r="2" fill="#4ADE80" />
        <text x="33" y="35" fill="#4ADE80" fontSize="5" fontWeight="bold" fontFamily="monospace">CH-04</text>

        {/* Side Control Panel */}
        {/* Upper Dial */}
        <circle cx="72" cy="33" r="4.5" fill="#D4AF37" stroke="#232B2B" strokeWidth="1.2" />
        <line x1="72" y1="31" x2="72" y2="34" stroke="#232B2B" strokeWidth="1.2" />
        {/* Lower Dial */}
        <circle cx="72" cy="43" r="3.8" fill="#D4AF37" stroke="#232B2B" strokeWidth="1.2" />
        <line x1="71" y1="43" x2="74" y2="43" stroke="#232B2B" strokeWidth="1.2" />
        {/* Amber LED */}
        <circle cx="72" cy="51" r="2" fill="#F97316" />
        {/* Speaker Slats */}
        <line x1="67" y1="56" x2="77" y2="56" stroke="#232B2B" strokeWidth="1.5" />
        <line x1="67" y1="59" x2="77" y2="59" stroke="#232B2B" strokeWidth="1.5" />
      </svg>
    )
  },
  {
    type: 'tv_modern',
    name: 'Flat TV and stand',
    category: 'TV & Media',
    icon: '📺',
    defaultX: 0.0,
    defaultZ: -2.8,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Rear Ambilight LED Bias Glow */}
        <rect x="14" y="10" width="72" height="42" rx="8" fill="#818CF8" opacity="0.35" />

        {/* Media Console Table (Bottom) */}
        <line x1="18" y1="64" x2="18" y2="76" stroke="#232B2B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="82" y1="64" x2="82" y2="76" stroke="#232B2B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="18" y1="70" x2="82" y2="70" stroke="#C4A482" strokeWidth="2" />
        {/* Mini Console box on shelf */}
        <rect x="24" y="67" width="12" height="3" fill="#232B2B" rx="0.5" />
        <circle cx="34" cy="68.5" r="0.8" fill="#22C55E" />
        {/* Tabletop */}
        <rect x="12" y="58" width="76" height="6" rx="1.5" fill="#C4A482" stroke="#232B2B" strokeWidth="1.5" />

        {/* Soundbar */}
        <rect x="28" y="53" width="44" height="4.5" rx="1.5" fill="#18181B" stroke="#232B2B" strokeWidth="1" />

        {/* TV Stand Base & Neck */}
        <rect x="42" y="50" width="16" height="3" rx="1" fill="#334155" stroke="#232B2B" strokeWidth="0.8" />
        <rect x="48" y="45" width="4" height="6" fill="#1E293B" />

        {/* Ultra-Slim OLED Screen */}
        <rect x="18" y="14" width="64" height="35" rx="2" fill="#0B0F19" stroke="#232B2B" strokeWidth="1.8" />

        {/* YouTube Red Icon */}
        <rect x="22" y="18" width="9" height="6" rx="2" fill="#EF4444" />
        <polygon points="25,20 28,21 25,22" fill="#FFFFFF" />
        <text x="34" y="23" fill="#FFFFFF" fontSize="4.5" fontWeight="bold">LOVI TV</text>
        <text x="76" y="23" fill="#94A3B8" fontSize="4" fontWeight="bold" textAnchor="end">4K HDR</text>

        {/* Equalizer Wave Bars */}
        <rect x="30" y="32" width="3" height="12" rx="1" fill="#06B6D4" />
        <rect x="35" y="28" width="3" height="16" rx="1" fill="#3B82F6" />
        <rect x="40" y="24" width="3" height="20" rx="1" fill="#8B5CF6" />
        <rect x="45" y="20" width="3" height="24" rx="1" fill="#EC4899" />
        <rect x="50" y="25" width="3" height="19" rx="1" fill="#8B5CF6" />
        <rect x="55" y="22" width="3" height="22" rx="1" fill="#3B82F6" />
        <rect x="60" y="29" width="3" height="15" rx="1" fill="#06B6D4" />
        <rect x="65" y="33" width="3" height="11" rx="1" fill="#10B981" />
      </svg>
    )
  },
  {
    type: 'toy_woody_buzz',
    name: 'Woody and Buzz',
    category: 'Toy Story',
    isToyStory: true,
    icon: '🤠',
    defaultX: 1.2,
    defaultZ: 0.8,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Base block */}
        <rect x="18" y="66" width="64" height="8" rx="2" fill="#D8B892" stroke="#232B2B" strokeWidth="1.5" />
        {/* Woody (left) */}
        {/* Hat */}
        <ellipse cx="34" cy="20" rx="16" ry="4" fill="#8B4513" stroke="#232B2B" strokeWidth="1.5" />
        <path d="M 27 20 Q 34 11 41 20 Z" fill="#8B4513" stroke="#232B2B" strokeWidth="1.5" />
        {/* Head */}
        <circle cx="34" cy="27" r="7" fill="#F8D7B8" stroke="#232B2B" strokeWidth="1.5" />
        {/* Scarf */}
        <circle cx="34" cy="35" r="4" fill="#D32F2F" />
        {/* Shirt & Vest */}
        <rect x="27" y="36" width="14" height="18" fill="#E8A725" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="26" y="37" width="4" height="15" fill="#FDFBF7" />
        <rect x="37" y="37" width="4" height="15" fill="#FDFBF7" />
        <circle cx="30" cy="40" r="1.5" fill="#FFD700" />
        {/* Jeans & boots */}
        <rect x="28" y="54" width="5" height="10" fill="#2A52BE" />
        <rect x="35" y="54" width="5" height="10" fill="#2A52BE" />
        <rect x="27" y="62" width="6" height="5" fill="#5D3A1A" />
        <rect x="35" y="62" width="6" height="5" fill="#5D3A1A" />

        {/* Buzz Lightyear (right) */}
        {/* Wings */}
        <polygon points="52,36 46,30 52,42" fill="#8B5CF6" stroke="#232B2B" strokeWidth="1" />
        <polygon points="76,36 82,30 76,42" fill="#8B5CF6" stroke="#232B2B" strokeWidth="1" />
        {/* Helmet / Head */}
        <circle cx="64" cy="26" r="8" fill="#8B5CF6" stroke="#232B2B" strokeWidth="1.5" />
        <circle cx="64" cy="27" r="6" fill="#F8D7B8" />
        {/* Torso & Armor */}
        <rect x="55" y="35" width="18" height="18" rx="3" fill="#F4F6F8" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="56" y="36" width="16" height="9" fill="#22C55E" />
        <circle cx="69" cy="40" r="2" fill="#EF4444" />
        {/* Legs */}
        <rect x="57" y="53" width="6" height="11" fill="#F4F6F8" stroke="#232B2B" strokeWidth="1" />
        <rect x="65" y="53" width="6" height="11" fill="#F4F6F8" stroke="#232B2B" strokeWidth="1" />
        <rect x="56" y="62" width="7" height="5" fill="#22C55E" />
        <rect x="65" y="62" width="7" height="5" fill="#22C55E" />
      </svg>
    )
  },
  {
    type: 'toy_rex',
    name: 'Rex',
    category: 'Toy Story',
    isToyStory: true,
    icon: '🦖',
    defaultX: -1.6,
    defaultZ: 1.2,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Tail */}
        <path d="M 32 54 C 20 54 15 42 12 40 C 18 48 24 58 36 60 Z" fill="#4AA843" stroke="#232B2B" strokeWidth="1.5" />
        {/* Body */}
        <ellipse cx="48" cy="48" rx="18" ry="16" fill="#4AA843" stroke="#232B2B" strokeWidth="2" />
        <ellipse cx="54" cy="50" rx="11" ry="12" fill="#76C86F" />
        {/* Legs */}
        <rect x="42" y="60" width="8" height="12" rx="2" fill="#4AA843" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="54" y="60" width="8" height="12" rx="2" fill="#4AA843" stroke="#232B2B" strokeWidth="1.5" />
        {/* Head & Big Jaw */}
        <path d="M 50 36 C 50 24 64 20 72 26 C 78 30 78 40 68 44 C 60 46 50 44 50 36 Z" fill="#4AA843" stroke="#232B2B" strokeWidth="2" />
        {/* Teeth */}
        <polygon points="62,40 64,36 66,40" fill="#FFFFFF" />
        <polygon points="66,40 68,36 70,40" fill="#FFFFFF" />
        {/* Eye */}
        <circle cx="62" cy="28" r="4.5" fill="#FFFFFF" stroke="#232B2B" strokeWidth="1.5" />
        <circle cx="63" cy="28" r="2" fill="#1A1A1A" />
        {/* Tiny Little Arm */}
        <path d="M 58 46 Q 66 48 64 52" fill="none" stroke="#4AA843" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    )
  },
  {
    type: 'toy_hamm_bank',
    name: 'Hamm the piggy bank',
    category: 'Toy Story',
    isToyStory: true,
    icon: '🐷',
    defaultX: 1.8,
    defaultZ: -1.2,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Coin sticking out */}
        <ellipse cx="48" cy="20" rx="8" ry="12" fill="#FFD700" stroke="#B45309" strokeWidth="1.5" transform="rotate(-15 48 20)" />
        {/* Piggy Body */}
        <ellipse cx="50" cy="48" rx="24" ry="18" fill="#F8B0D3" stroke="#232B2B" strokeWidth="2" />
        {/* Feet */}
        <rect x="36" y="62" width="7" height="8" rx="3" fill="#EE7DAF" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="56" y="62" width="7" height="8" rx="3" fill="#EE7DAF" stroke="#232B2B" strokeWidth="1.5" />
        {/* Snout */}
        <ellipse cx="68" cy="48" rx="8" ry="7" fill="#EE7DAF" stroke="#232B2B" strokeWidth="1.5" />
        <circle cx="66" cy="48" r="1.5" fill="#1A1A1A" />
        <circle cx="70" cy="48" r="1.5" fill="#1A1A1A" />
        {/* Eye & Brow */}
        <circle cx="58" cy="42" r="2.5" fill="#1A1A1A" />
        <path d="M 56 38 Q 59 36 62 38" fill="none" stroke="#232B2B" strokeWidth="1.2" />
        {/* Ears */}
        <polygon points="40,34 34,22 46,28" fill="#EE7DAF" stroke="#232B2B" strokeWidth="1.5" />
        <polygon points="54,32 58,20 64,28" fill="#EE7DAF" stroke="#232B2B" strokeWidth="1.5" />
        {/* Curly Tail */}
        <path d="M 26 48 Q 20 46 22 42 Q 26 42 24 46" fill="none" stroke="#F8B0D3" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    )
  },
  {
    type: 'toy_slinky',
    name: 'Slinky Dog',
    category: 'Toy Story',
    isToyStory: true,
    icon: '🐕',
    defaultX: -0.6,
    defaultZ: 1.4,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Hindquarters */}
        <ellipse cx="28" cy="50" rx="10" ry="9" fill="#965A2C" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="22" y="56" width="5" height="12" fill="#965A2C" stroke="#232B2B" strokeWidth="1" />
        <rect x="29" y="56" width="5" height="12" fill="#965A2C" stroke="#232B2B" strokeWidth="1" />
        {/* Spring tail */}
        <path d="M 20 48 Q 14 42 16 36" fill="none" stroke="#94A3B8" strokeWidth="2" />
        <circle cx="16" cy="35" r="3" fill="#543216" />
        {/* Slinky Coils */}
        <ellipse cx="38" cy="50" rx="5" ry="9" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
        <ellipse cx="45" cy="50" rx="5" ry="9" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
        <ellipse cx="52" cy="50" rx="5" ry="9" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
        <ellipse cx="59" cy="50" rx="5" ry="9" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
        {/* Front Chest & Head */}
        <ellipse cx="68" cy="50" rx="10" ry="10" fill="#965A2C" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="64" y="56" width="5" height="12" fill="#965A2C" stroke="#232B2B" strokeWidth="1" />
        <rect x="71" y="56" width="5" height="12" fill="#965A2C" stroke="#232B2B" strokeWidth="1" />
        <ellipse cx="74" cy="40" rx="9" ry="8" fill="#965A2C" stroke="#232B2B" strokeWidth="1.5" />
        <ellipse cx="81" cy="42" rx="6" ry="4" fill="#965A2C" stroke="#232B2B" strokeWidth="1.5" />
        <circle cx="85" cy="41" r="2" fill="#1A1A1A" />
        {/* Floppy ear */}
        <path d="M 72 35 C 68 35 66 48 70 52 C 73 52 75 42 74 35 Z" fill="#543216" stroke="#232B2B" strokeWidth="1.5" />
      </svg>
    )
  },
  {
    type: 'toy_forky',
    name: 'Forky',
    category: 'Toy Story',
    isToyStory: true,
    icon: '🍴',
    defaultX: 0.6,
    defaultZ: 1.2,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Popsicle Stick Base */}
        <polygon points="32,74 68,74 64,68 36,68" fill="#EAD8C2" stroke="#232B2B" strokeWidth="1.5" />
        <path d="M 44 71 Q 50 67 56 71" fill="none" stroke="#3B82F6" strokeWidth="2" />
        <ellipse cx="50" cy="67" rx="10" ry="5" fill="#E2E8F0" stroke="#232B2B" strokeWidth="1" />
        {/* Spork Body */}
        <line x1="50" y1="36" x2="50" y2="66" stroke="#FDFBF7" strokeWidth="5" strokeLinecap="round" />
        {/* Spork Head */}
        <ellipse cx="50" cy="30" rx="14" ry="12" fill="#FDFBF7" stroke="#232B2B" strokeWidth="2" />
        {/* Tines */}
        <line x1="42" y1="20" x2="42" y2="14" stroke="#FDFBF7" strokeWidth="3" strokeLinecap="round" />
        <line x1="47" y1="19" x2="47" y2="13" stroke="#FDFBF7" strokeWidth="3" strokeLinecap="round" />
        <line x1="53" y1="19" x2="53" y2="13" stroke="#FDFBF7" strokeWidth="3" strokeLinecap="round" />
        <line x1="58" y1="20" x2="58" y2="14" stroke="#FDFBF7" strokeWidth="3" strokeLinecap="round" />
        {/* Red Eyebrow */}
        <path d="M 42 22 Q 50 18 58 24" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
        {/* Mismatched Googly Eyes */}
        <circle cx="45" cy="28" r="4.5" fill="#FFFFFF" stroke="#232B2B" strokeWidth="1" />
        <circle cx="45" cy="28" r="2" fill="#1A1A1A" />
        <circle cx="54" cy="29" r="3" fill="#FFFFFF" stroke="#232B2B" strokeWidth="1" />
        <circle cx="54" cy="29" r="1.5" fill="#1A1A1A" />
        {/* Red Pipe Cleaner Arms */}
        <path d="M 50 48 Q 30 46 24 38 Q 20 40 22 44" fill="none" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
        <path d="M 50 48 Q 70 42 76 34 Q 80 36 78 40" fill="none" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
      </svg>
    )
  },
  {
    type: 'toy_space_lamp',
    name: 'Space ranger lamp',
    category: 'Toy Story',
    isLight: true,
    isToyStory: true,
    icon: '🚀',
    defaultX: 2.2,
    defaultZ: -1.8,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Green Laser Halo Glow */}
        <circle cx="50" cy="32" r="24" fill="#22C55E" opacity="0.3" />
        <circle cx="50" cy="32" r="15" fill="#4ADE80" opacity="0.6" />
        {/* Stand Base */}
        <ellipse cx="50" cy="70" rx="18" ry="6" fill="#1E293B" stroke="#232B2B" strokeWidth="1.5" />
        <line x1="50" y1="36" x2="50" y2="70" stroke="#E2E8F0" strokeWidth="3.5" />
        {/* Purple Ring */}
        <ellipse cx="50" cy="42" rx="10" ry="3" fill="#8B5CF6" />
        {/* Glowing Visor Bulb */}
        <circle cx="50" cy="30" r="12" fill="#4ADE80" stroke="#22C55E" strokeWidth="2" />
        <path d="M 44 26 Q 50 22 56 26" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.8" />
      </svg>
    )
  },
  {
    type: 'toy_alien_claw_lamp',
    name: 'The Claw light',
    category: 'Toy Story',
    isLight: true,
    isToyStory: true,
    icon: '👽',
    defaultX: -2.2,
    defaultZ: -1.6,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Neon green glow */}
        <circle cx="54" cy="38" r="20" fill="#93E02A" opacity="0.35" />
        {/* Stand */}
        <ellipse cx="36" cy="70" rx="14" ry="5" fill="#334155" stroke="#232B2B" strokeWidth="1.5" />
        <path d="M 36 70 L 36 22 L 54 22 L 54 30" fill="none" stroke="#334155" strokeWidth="3.5" />
        {/* The Claw Prongs */}
        <path d="M 48 34 L 54 30 L 60 34" fill="none" stroke="#E2E8F0" strokeWidth="2.5" />
        <line x1="48" y1="34" x2="46" y2="42" stroke="#E2E8F0" strokeWidth="2" />
        <line x1="60" y1="34" x2="62" y2="42" stroke="#E2E8F0" strokeWidth="2" />
        {/* Glowing Orb */}
        <circle cx="54" cy="40" r="7" fill="#93E02A" stroke="#FFFFFF" strokeWidth="1" />
        {/* Mini 3-Eyed Alien looking up */}
        <ellipse cx="54" cy="62" rx="7" ry="8" fill="#1E40AF" />
        <ellipse cx="54" cy="55" rx="8" ry="5" fill="#98E02C" />
        <circle cx="50" cy="54" r="1.5" fill="#FFFFFF" />
        <circle cx="54" cy="54" r="1.5" fill="#FFFFFF" />
        <circle cx="58" cy="54" r="1.5" fill="#FFFFFF" />
        <line x1="54" y1="50" x2="54" y2="46" stroke="#98E02C" strokeWidth="1.5" />
        <circle cx="54" cy="45" r="1.2" fill="#98E02C" />
      </svg>
    )
  },
  {
    type: 'toy_pixar_ball',
    name: 'Luxo ball and lamp',
    category: 'Toy Story',
    isLight: true,
    isToyStory: true,
    icon: '⭐',
    defaultX: 0.0,
    defaultZ: 1.5,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Pixar Ball (Left) */}
        <circle cx="36" cy="48" r="18" fill="#FFD200" stroke="#232B2B" strokeWidth="1.5" />
        {/* Blue band */}
        <path d="M 20 48 Q 36 42 52 48 Q 52 54 36 54 Q 20 54 20 48 Z" fill="#0055A5" />
        {/* Red star */}
        <polygon points="36,41 38,46 43,46 39,49 41,54 36,51 31,54 33,49 29,46 34,46" fill="#DE2910" />
        {/* Architect Desk Lamp (Right) */}
        {/* Glow */}
        <circle cx="42" cy="38" r="14" fill="#FFF1C5" opacity="0.4" />
        <ellipse cx="72" cy="68" rx="10" ry="4" fill="#94A3B8" stroke="#232B2B" strokeWidth="1.2" />
        <line x1="72" y1="68" x2="65" y2="48" stroke="#64748B" strokeWidth="2.5" />
        <line x1="65" y1="48" x2="52" y2="34" stroke="#64748B" strokeWidth="2.5" />
        {/* Lamp Cone Shade pointing down at ball */}
        <polygon points="46,30 54,26 48,42" fill="#94A3B8" stroke="#232B2B" strokeWidth="1.5" />
      </svg>
    )
  },
  {
    type: 'cat_bed',
    name: 'Sleeping kitten',
    category: 'Cozy',
    icon: '🐱',
    defaultX: 2.2,
    defaultZ: 1.4,
    // SVG Picture Preview
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        <ellipse cx="50" cy="55" rx="38" ry="18" fill="#EDE2D1" stroke="#232B2B" strokeWidth="2.5" />
        <ellipse cx="50" cy="50" rx="32" ry="14" fill="#DFCEBA" />
        {/* Curled cat */}
        <ellipse cx="48" cy="48" rx="18" ry="12" fill="#E89858" stroke="#232B2B" strokeWidth="2" />
        <circle cx="36" cy="44" r="9" fill="#E89858" stroke="#232B2B" strokeWidth="2" />
        <polygon points="30,38 34,44 28,44" fill="#D97A38" stroke="#232B2B" strokeWidth="1.5" />
        <polygon points="36,36 40,42 34,42" fill="#D97A38" stroke="#232B2B" strokeWidth="1.5" />
        {/* Sleeping face */}
        <path d="M 33 46 Q 35 48 37 46" fill="none" stroke="#232B2B" strokeWidth="1.5" />
        {/* Tail */}
        <path d="M 64 52 Q 68 46 60 42" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        <text x="68" y="32" fontSize="11" fill="#CE7E60" fontWeight="bold">Zzz</text>
      </svg>
    )
  },
  {
    type: 'guitar',
    name: 'Guitar',
    category: 'Music',
    icon: '🎸',
    defaultX: -2.6,
    defaultZ: -0.4,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Stand */}
        <line x1="50" y1="20" x2="50" y2="70" stroke="#333333" strokeWidth="3" />
        <line x1="50" y1="70" x2="35" y2="76" stroke="#333333" strokeWidth="2.5" />
        <line x1="50" y1="70" x2="65" y2="76" stroke="#333333" strokeWidth="2.5" />
        {/* Guitar Body */}
        <ellipse cx="50" cy="52" rx="15" ry="18" fill="#B56528" stroke="#232B2B" strokeWidth="2" />
        <ellipse cx="50" cy="36" rx="11" ry="12" fill="#B56528" stroke="#232B2B" strokeWidth="2" />
        <circle cx="50" cy="42" r="5" fill="#1A1410" />
        {/* Neck */}
        <rect x="48" y="10" width="4" height="26" fill="#D89C62" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="47" y="6" width="6" height="7" fill="#B56528" stroke="#232B2B" strokeWidth="1.5" />
        {/* Strings */}
        <line x1="49" y1="8" x2="49" y2="58" stroke="#FFFFFF" strokeWidth="1" opacity="0.8" />
        <line x1="51" y1="8" x2="51" y2="58" stroke="#FFFFFF" strokeWidth="1" opacity="0.8" />
      </svg>
    )
  },
  {
    type: 'sunset_lamp',
    name: 'Sunset lamp',
    category: 'Lights',
    icon: '🌅',
    defaultX: 2.7,
    defaultZ: -1.7,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Background glow circle */}
        <circle cx="50" cy="30" r="24" fill="#FF8C42" opacity="0.35" />
        <circle cx="50" cy="30" r="16" fill="#FFD166" opacity="0.6" />
        {/* Lamp Base & Pole */}
        <ellipse cx="50" cy="72" rx="14" ry="4" fill="#222222" stroke="#232B2B" strokeWidth="1.5" />
        <line x1="50" y1="28" x2="50" y2="72" stroke="#222222" strokeWidth="3" />
        {/* Head */}
        <circle cx="50" cy="28" r="8" fill="#222222" />
        <circle cx="50" cy="28" r="6" fill="#FF7A00" />
        <circle cx="50" cy="28" r="3" fill="#FFF3B0" />
      </svg>
    )
  },
  {
    type: 'bookshelf',
    name: 'Bookshelf',
    category: 'Furniture',
    icon: '📚',
    defaultX: -2.8,
    defaultZ: 1.6,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Frame */}
        <rect x="25" y="10" width="50" height="64" rx="2" fill="#9B7A58" stroke="#232B2B" strokeWidth="2.5" />
        {/* Shelves */}
        <line x1="25" y1="30" x2="75" y2="30" stroke="#232B2B" strokeWidth="2.5" />
        <line x1="25" y1="50" x2="75" y2="50" stroke="#232B2B" strokeWidth="2.5" />
        {/* Books Shelf 1 */}
        <rect x="30" y="14" width="6" height="15" fill="#CE7E60" />
        <rect x="37" y="12" width="7" height="17" fill="#34445C" />
        <rect x="45" y="15" width="5" height="14" fill="#A8B9A0" />
        <circle cx="65" cy="24" r="5" fill="#4F772D" />
        {/* Books Shelf 2 */}
        <rect x="30" y="34" width="7" height="15" fill="#E9B872" />
        <rect x="38" y="32" width="6" height="17" fill="#8A6D88" />
        <rect x="45" y="35" width="8" height="14" fill="#3D5A80" />
        {/* Shelf 3 items */}
        <rect x="32" y="54" width="9" height="15" fill="#CE7E60" />
        <rect x="42" y="55" width="14" height="14" fill="#EAD8C2" stroke="#232B2B" strokeWidth="1" />
      </svg>
    )
  },
  {
    type: 'neon_heart',
    name: 'Neon heart',
    category: 'Lights',
    icon: '💖',
    defaultX: 0.0,
    defaultZ: -3.3,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Glow */}
        <path d="M 50 62 C 20 40 20 22 36 18 C 44 16 48 22 50 26 C 52 22 56 16 64 18 C 80 22 80 40 50 62 Z" fill="none" stroke="#FF4D6D" strokeWidth="10" opacity="0.3" strokeLinecap="round" />
        {/* Tube */}
        <path d="M 50 62 C 20 40 20 22 36 18 C 44 16 48 22 50 26 C 52 22 56 16 64 18 C 80 22 80 40 50 62 Z" fill="#FFE5EC" stroke="#FF2A55" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    type: 'coffee_station',
    name: 'Coffee cart',
    category: 'Furniture',
    icon: '☕',
    defaultX: 2.4,
    defaultZ: -0.6,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Cart */}
        <rect x="22" y="38" width="56" height="34" rx="2" fill="#8D6E63" stroke="#232B2B" strokeWidth="2" />
        <rect x="18" y="34" width="64" height="5" rx="1" fill="#FDFBF7" stroke="#232B2B" strokeWidth="1.5" />
        {/* Espresso Machine */}
        <rect x="28" y="16" width="26" height="18" rx="2" fill="#34445C" stroke="#232B2B" strokeWidth="1.5" />
        <line x1="32" y1="28" x2="32" y2="34" stroke="#D4AF37" strokeWidth="2.5" />
        {/* Mugs */}
        <rect x="58" y="24" width="8" height="9" rx="1" fill="#A8B9A0" stroke="#232B2B" strokeWidth="1.5" />
        <rect x="68" y="24" width="8" height="9" rx="1" fill="#CE7E60" stroke="#232B2B" strokeWidth="1.5" />
      </svg>
    )
  },
  {
    type: 'telescope',
    name: 'Telescope',
    category: 'Cozy',
    icon: '🔭',
    defaultX: -1.2,
    defaultZ: -2.8,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Tripod */}
        <line x1="50" y1="42" x2="34" y2="74" stroke="#5D4037" strokeWidth="3" />
        <line x1="50" y1="42" x2="66" y2="74" stroke="#5D4037" strokeWidth="3" />
        <line x1="50" y1="42" x2="50" y2="76" stroke="#5D4037" strokeWidth="2" />
        {/* Barrel tilted */}
        <g transform="rotate(-28 50 38)">
          <rect x="26" y="33" width="48" height="10" rx="2" fill="#D4AF37" stroke="#232B2B" strokeWidth="2" />
          <ellipse cx="74" cy="38" rx="3" ry="5" fill="#80D8FF" stroke="#232B2B" strokeWidth="1" />
        </g>
      </svg>
    )
  },
  {
    type: 'photo_easel',
    name: 'Easel',
    category: 'Art',
    icon: '🎨',
    defaultX: -2.7,
    defaultZ: 1.8,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Easel */}
        <line x1="50" y1="12" x2="30" y2="74" stroke="#B59B82" strokeWidth="2.5" />
        <line x1="50" y1="12" x2="70" y2="74" stroke="#B59B82" strokeWidth="2.5" />
        <line x1="50" y1="12" x2="50" y2="76" stroke="#9B7A58" strokeWidth="2" />
        <line x1="26" y1="52" x2="74" y2="52" stroke="#B59B82" strokeWidth="3" />
        {/* Canvas */}
        <rect x="32" y="24" width="36" height="26" rx="1" fill="#FAF5ED" stroke="#232B2B" strokeWidth="1.5" />
        <circle cx="50" cy="35" r="5" fill="#E07A5F" />
        <text x="50" y="46" fontSize="7" fill="#232B2B" textAnchor="middle" fontWeight="bold">You & Me</text>
      </svg>
    )
  },
  {
    type: 'floor_lamp',
    name: 'Floor lamp',
    category: 'Lights',
    icon: '💡',
    defaultX: 2.6,
    defaultZ: 0.4,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        <ellipse cx="36" cy="74" rx="12" ry="4" fill="#34445C" stroke="#232B2B" strokeWidth="1.5" />
        {/* Arched stem */}
        <path d="M 36 74 L 36 30 Q 36 12 56 16 L 68 20" fill="none" stroke="#34445C" strokeWidth="3" strokeLinecap="round" />
        {/* Shade */}
        <polygon points="62,26 76,26 80,38 58,38" fill="#FCF8ED" stroke="#232B2B" strokeWidth="1.5" />
        {/* Warm light cone */}
        <polygon points="60,39 78,39 88,68 50,68" fill="#FFE8B3" opacity="0.3" />
      </svg>
    )
  },
  {
    type: 'plant_pot',
    name: 'Monstera',
    category: 'Plants',
    icon: '🪴',
    defaultX: 2.6,
    defaultZ: -2.3,
    renderPreview: () => (
      <svg viewBox="0 0 100 80" style={{ width: '100%', height: '100%' }}>
        {/* Pot */}
        <polygon points="40,50 60,50 56,72 44,72" fill="#CE7E60" stroke="#232B2B" strokeWidth="2" />
        <rect x="38" y="47" width="24" height="4" rx="1" fill="#B36548" stroke="#232B2B" strokeWidth="1.5" />
        {/* Leaves */}
        <ellipse cx="44" cy="34" rx="9" ry="14" fill="#3D6745" transform="rotate(-25 44 34)" stroke="#232B2B" strokeWidth="1.5" />
        <ellipse cx="56" cy="32" rx="9" ry="14" fill="#4D7A54" transform="rotate(25 56 32)" stroke="#232B2B" strokeWidth="1.5" />
        <ellipse cx="50" cy="24" rx="8" ry="15" fill="#3D6745" stroke="#232B2B" strokeWidth="1.5" />
      </svg>
    )
  }
];

const ROOM_THEME_PRESETS = [
  {
    id: 'toystory_andy',
    name: "Andy's Cloud Room (Toy Story)",
    icon: '🧸',
    wallColor: '#5EA7DF',
    floorColor: '#C68B59',
    sofaColor: '#D97706',
    rugColor: '#FEF3C7',
    hasFairyLights: false,
    hasFireplace: false,
    isToyStory: true,
    toyStorySubTheme: 'andy',
  },
  {
    id: 'toystory_alien',
    name: 'Pizza Planet Arcade (Alien)',
    icon: '🛸',
    wallColor: '#18103A',
    floorColor: '#2D1B4E',
    sofaColor: '#10B981',
    rugColor: '#312E81',
    hasFairyLights: true,
    hasFireplace: false,
    isToyStory: true,
    toyStorySubTheme: 'alien',
  },
  {
    id: 'cabin',
    name: 'Vancouver Pine Cabin',
    icon: '🌲',
    wallColor: '#C9A683',
    floorColor: '#BCA084',
    sofaColor: '#CE7E60',
    rugColor: '#F2ECE2',
    hasFairyLights: true,
    hasFireplace: true,
  },
  {
    id: 'loft',
    name: 'Tokyo Shibuya Loft',
    icon: '🗼',
    wallColor: '#DFE5EA',
    floorColor: '#2D3748',
    sofaColor: '#34445C',
    rugColor: '#E2E8F0',
    hasFairyLights: true,
    hasFireplace: false,
  },
  {
    id: 'kyoto',
    name: 'Kyoto Machiya Teahouse',
    icon: '🍵',
    wallColor: '#DFD5C6',
    floorColor: '#CBB89D',
    sofaColor: '#7A8B7B',
    rugColor: '#D8CCA3',
    hasFairyLights: false,
    hasFireplace: false,
  },
  {
    id: 'santorini',
    name: 'Santorini Cliff Villa',
    icon: '🌊',
    wallColor: '#FAFAFA',
    floorColor: '#E5DACB',
    sofaColor: '#2B5876',
    rugColor: '#EDF2F4',
    hasFairyLights: true,
    hasFireplace: false,
  },
  {
    id: 'pastel',
    name: 'Pastel Dream Sanctuary',
    icon: '🌸',
    wallColor: '#F6E7E4',
    floorColor: '#EAD8C2',
    sofaColor: '#D88A8A',
    rugColor: '#FFF1F2',
    hasFairyLights: true,
    hasFireplace: false,
  },
  {
    id: 'boho',
    name: 'Boho Terracotta Studio',
    icon: '🕯️',
    wallColor: '#E8D3C0',
    floorColor: '#9B7A58',
    sofaColor: '#BF573F',
    rugColor: '#F4ECE1',
    hasFairyLights: true,
    hasFireplace: true,
  }
];

const WALL_COLORS = [
  { name: 'Warm Birch Cabin', hex: '#C9A683' },
  { name: 'Sage Linen', hex: '#E4ECE0' },
  { name: 'Nordic Clean White', hex: '#FAFAF8' },
  { name: 'Kyoto Washi', hex: '#DFD5C6' },
  { name: 'Soft Terracotta', hex: '#E8D3C0' },
  { name: 'Blush Cream', hex: '#F6E7E4' },
  { name: 'Tokyo Loft Slate', hex: '#3B444C' },
];

const FLOOR_COLORS = [
  { name: 'Honey Oak Planks', hex: '#EAD8C2' },
  { name: 'Pine Cabin Wood', hex: '#BCA084' },
  { name: 'Kyoto Tatami Mat', hex: '#CBB89D' },
  { name: 'Dark Walnut Planks', hex: '#8D6E63' },
  { name: 'Santorini Sand Tile', hex: '#E5DACB' },
  { name: 'Modern Charcoal Slate', hex: '#2D3748' },
];

const RUG_COLORS = [
  { name: 'Fluffy Cream Wool', hex: '#F2ECE2' },
  { name: 'Sage Meadow', hex: '#D7E3D2' },
  { name: 'Warm Terracotta', hex: '#E59880' },
  { name: 'Blush Rose Heart', hex: '#FFF1F2' },
  { name: 'Midnight Charcoal', hex: '#34445C' },
];

const CATEGORIES = ['All', ...new Set(DECORATION_CATALOG.map((item) => item.category))];
export const furnitureName = (item) => DECORATION_CATALOG.find((c) => c.type === item.type)?.name || item.name;

function Swatches({ label, colors, value, onPick }) {
  return (
    <fieldset className="room-swatches">
      <legend>{label}</legend>
      {colors.map((c) => (
        <button key={c.hex} type="button" title={c.name} aria-label={c.name} aria-pressed={value.toLowerCase() === c.hex.toLowerCase()} style={{ background: c.hex }} onClick={() => { playPopSound(); onPick(c.hex); }} />
      ))}
    </fieldset>
  );
}

export default function RoomCustomizerModal({ isOpen, onClose, roomConfig, updateRoomConfig, roomMode = 'shared', onEnterLivePlacingMode }) {
  const [targetRoom, setTargetRoom] = useState(roomMode === 'mine' ? 'mine' : 'shared');
  const [tab, setTab] = useState('furniture');
  const [selectedId, setSelectedId] = useState(null);
  const [category, setCategory] = useState('All');
  const planRef = useRef(null);

  if (!isOpen) return null;

  const mine = Array.isArray(roomConfig?.decorations) ? roomConfig.decorations : [];
  const shared = Array.isArray(roomConfig?.sharedDecorations) ? roomConfig.sharedDecorations : mine;
  const items = targetRoom === 'shared' ? shared : mine;
  const selected = items.find((d) => d.id === selectedId);
  const save = (list) => updateRoomConfig(targetRoom === 'shared' ? { sharedDecorations: list } : { decorations: list });
  const change = (item) => save(putItem(items, item.id, item));
  const nudge = (dx, dz) => change(settle(selected, selected.x + dx, selected.z + dz, false));

  // New things go to a free place, and from there you drag them where you want
  const add = ({ type, name, defaultX, defaultZ }) => {
    playPopSound();
    const isToyStory = targetRoom === 'shared' && Boolean(roomConfig?.isToyStory);
    const item = freeSpot({ id: `dec-${type}-${Date.now()}`, type, name, x: defaultX, z: defaultZ, rotation: 0 }, items, fixedFurniture(targetRoom, { isToyStory, hasFireplace: roomConfig?.hasFireplace }));
    save([...items, item]);
    if (targetRoom === roomMode) onEnterLivePlacingMode(item.id);
    else { setSelectedId(item.id); planRef.current?.scrollIntoView({ block: 'nearest' }); }
  };

  const applyPreset = ({ id, name, icon: _icon, ...look }) => {
    playPopSound();
    updateRoomConfig({ ...look, placeId: id, placeName: name, isToyStory: !!look.isToyStory, toyStorySubTheme: look.toyStorySubTheme || null });
  };

  return (
    <dialog
      className="room-editor"
      aria-label="Decorate"
      ref={(el) => { if (el && !el.open) el.showModal(); }}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="room-editor-body">
        <header>
          <h2>Decorate</h2>
          <button type="button" className="room-tool" aria-label="Close" onClick={onClose}><X size={18} /></button>
          <nav className="settings-tabs" aria-label="Decorate">
            {[['furniture', 'Furniture'], ['look', 'Walls and floor']].map(([id, label]) => (
              <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => { playPopSound(); setTab(id); }}>{label}</button>
            ))}
          </nav>
        </header>

        {tab === 'furniture' ? (
          <div className="room-editor-scroll">
            <div className="room-choice" role="group" aria-label="Which room">
              {[['shared', 'Our room'], ['mine', 'My room']].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={targetRoom === id} onClick={() => { playPopSound(); setTargetRoom(id); setSelectedId(null); }}>{label}</button>
              ))}
            </div>

            <div ref={planRef}><RoomFloorPlan items={items} selectedId={selectedId} onSelect={setSelectedId} onMove={change} itemName={furnitureName} room={targetRoom} roomConfig={roomConfig} /></div>

            {selected ? (
              <div className="room-selected">
                <strong>{furnitureName(selected)}</strong>
                <button type="button" className="room-tool" aria-label="Move left" onClick={() => nudge(-0.2, 0)}><ArrowLeft size={18} /></button>
                <button type="button" className="room-tool" aria-label="Move back" onClick={() => nudge(0, -0.2)}><ArrowUp size={18} /></button>
                <button type="button" className="room-tool" aria-label="Move forward" onClick={() => nudge(0, 0.2)}><ArrowDown size={18} /></button>
                <button type="button" className="room-tool" aria-label="Move right" onClick={() => nudge(0.2, 0)}><ArrowRight size={18} /></button>
                <button type="button" className="room-tool" aria-label="Turn" onClick={() => { playPopSound(); change(turned(selected)); }}><RotateCw size={18} /></button>
                <button type="button" className="room-tool" aria-label="Remove" onClick={() => { playPokeSound(); save(items.filter((d) => d.id !== selected.id)); setSelectedId(null); }}><Trash2 size={18} /></button>
              </div>
            ) : <p className="room-hint">{items.length ? 'Drag something to move it. Tap it to turn it or take it away.' : 'Nothing here yet. Pick something below.'}</p>}

            <div className="room-filter" role="group" aria-label="Kind of furniture">
              {CATEGORIES.map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => { playPopSound(); setCategory(c); }}>{c}</button>)}
            </div>
            <div className="room-catalog">
              {DECORATION_CATALOG.filter((item) => category === 'All' || item.category === category).map((item) => (
                <button key={item.type} type="button" onClick={() => add(item)}>
                  <span aria-hidden="true">{item.renderPreview()}</span>
                  <strong>{item.name}</strong>
                  <small>{items.some((d) => d.type === item.type) ? 'Add another' : 'Add'}</small>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="room-editor-scroll">
            <label className="room-name">Room name
              <input key={roomConfig?.placeName} type="text" maxLength={60} defaultValue={roomConfig?.placeName || ''} onBlur={(e) => { const placeName = e.target.value.trim(); if (placeName && placeName !== roomConfig?.placeName) updateRoomConfig({ placeName }); }} />
            </label>
            <div className="room-presets">
              {ROOM_THEME_PRESETS.map((p) => (
                <button key={p.id} type="button" aria-pressed={roomConfig?.placeId === p.id} onClick={() => applyPreset(p)}>
                  <svg viewBox="0 0 120 64" aria-hidden="true">
                    <rect width="120" height="64" fill={p.wallColor} />
                    <path d="M0 44h120v20H0z" fill={p.floorColor} />
                    <ellipse cx="60" cy="56" rx="40" ry="6" fill={p.rugColor} />
                    <path d="M36 28h48v22H36z M30 36h10v14H30z M80 36h10v14H80z" fill={p.sofaColor} />
                  </svg>
                  {p.name}
                </button>
              ))}
            </div>
            <Swatches label="Walls" colors={WALL_COLORS} value={roomConfig?.wallColor || ''} onPick={(wallColor) => updateRoomConfig({ wallColor })} />
            <Swatches label="Floor" colors={FLOOR_COLORS} value={roomConfig?.floorColor || ''} onPick={(floorColor) => updateRoomConfig({ floorColor })} />
            <Swatches label="Rug" colors={RUG_COLORS} value={roomConfig?.rugColor || ''} onPick={(rugColor) => updateRoomConfig({ rugColor })} />
            <label className="settings-check"><input type="checkbox" checked={!!roomConfig?.hasFairyLights} onChange={(e) => updateRoomConfig({ hasFairyLights: e.target.checked })} /><span>Fairy lights</span></label>
            <label className="settings-check"><input type="checkbox" checked={!!roomConfig?.hasFireplace} onChange={(e) => updateRoomConfig({ hasFireplace: e.target.checked })} /><span>Fireplace</span></label>
          </div>
        )}

        <footer>
          {tab === 'furniture' && targetRoom === roomMode && items.length > 0 && <button type="button" className="btn-outline" onClick={() => onEnterLivePlacingMode(selectedId || items[0].id)}>Move things in the room</button>}
          <button type="button" className="btn-primary" onClick={onClose}>Done</button>
        </footer>
      </div>
    </dialog>
  );
}
