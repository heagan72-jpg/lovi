import React from 'react';

export default function AvatarRenderer({ avatar, size = 64, className = '', emotion = 'normal' }) {
  const {
    skin = '#F3CFB6',
    hairStyle = 'wavy',
    hairColor = '#3E2723',
    outfit = 'sweater',
    outfitColor = '#A8B9A0',
    accessory = 'blush',
    expression = 'smile',
  } = avatar || {};

  const currentExpr = emotion !== 'normal' ? emotion : expression;

  return (
    <div 
      className={`avatar-renderer ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        overflow: 'hidden',
        background: 'var(--bg-muted)',
        border: '2px solid var(--border-subtle)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        flexShrink: 0,
        boxShadow: 'var(--shadow-sm)'
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width="100%"
        height="100%"
        style={{ display: 'block' }}
      >
        {/* Soft background glow */}
        <circle cx="50" cy="50" r="48" fill="var(--bg-card-subtle)" />

        {/* Back Hair (if long/wavy/bob) */}
        {hairStyle === 'wavy' && (
          <path d="M 22 45 Q 18 80 34 85 Q 40 75 30 52 Z" fill={hairColor} />
        )}
        {hairStyle === 'wavy' && (
          <path d="M 78 45 Q 82 80 66 85 Q 60 75 70 52 Z" fill={hairColor} />
        )}
        {hairStyle === 'bob' && (
          <ellipse cx="50" cy="54" rx="30" ry="26" fill={hairColor} />
        )}

        {/* Torso & Outfit */}
        <g id="clothing">
          {outfit === 'woody' ? (
            /* Woody: Sheriff Cowboy Outfit with Red Bandana, Cow-Print Vest, Yellow Plaid Shirt, & Sheriff Star Badge */
            <g id="woody-costume">
              {/* Yellow Shirt Base */}
              <path
                d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z"
                fill="#FFD200"
              />
              {/* Red Grid Checkered Plaid Pattern Lines */}
              <line x1="28" y1="75" x2="72" y2="75" stroke="#D32F2F" strokeWidth="1" opacity="0.65" />
              <line x1="24" y1="83" x2="76" y2="83" stroke="#D32F2F" strokeWidth="1" opacity="0.65" />
              <line x1="23" y1="91" x2="77" y2="91" stroke="#D32F2F" strokeWidth="1" opacity="0.65" />
              <line x1="38" y1="67" x2="38" y2="95" stroke="#D32F2F" strokeWidth="1" opacity="0.65" />
              <line x1="50" y1="67" x2="50" y2="95" stroke="#D32F2F" strokeWidth="1" opacity="0.65" />
              <line x1="62" y1="67" x2="62" y2="95" stroke="#D32F2F" strokeWidth="1" opacity="0.65" />

              {/* Cowhide Print Vest (White with authentic black cow spots) */}
              {/* Left Vest Flap */}
              <path d="M 23 95 C 23 72 33 68 44 68 L 44 95 L 23 95 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.5" />
              <ellipse cx="28" cy="78" rx="4" ry="5" fill="#1C1917" />
              <ellipse cx="36" cy="88" rx="3.5" ry="3" fill="#1C1917" />
              <ellipse cx="38" cy="71" rx="2.5" ry="2" fill="#1C1917" />

              {/* Right Vest Flap */}
              <path d="M 77 95 C 77 72 67 68 56 68 L 56 95 L 77 95 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.5" />
              <ellipse cx="71" cy="80" rx="3.5" ry="4.5" fill="#1C1917" />
              <ellipse cx="63" cy="89" rx="4" ry="3" fill="#1C1917" />
              <ellipse cx="64" cy="73" rx="3" ry="2.5" fill="#1C1917" />

              {/* Western Leather Rodeo Belt & Buckle */}
              <rect x="28" y="90" width="44" height="5" fill="#78350F" />
              <rect x="43" y="89" width="14" height="6" rx="2" fill="#F59E0B" stroke="#B45309" strokeWidth="0.8" />
              <ellipse cx="50" cy="92" rx="2.5" ry="1.5" fill="#D97706" />

              {/* Red Silk Bandana / Neckerchief around Neck */}
              <polygon points="41,66 59,66 50,75" fill="#DC2626" />
              <circle cx="50" cy="75" r="2" fill="#B91C1C" />
              <path d="M 49 76 Q 46 80 44 79" stroke="#B91C1C" strokeWidth="1.2" strokeLinecap="round" fill="none" />
              <path d="M 51 76 Q 54 80 56 79" stroke="#B91C1C" strokeWidth="1.2" strokeLinecap="round" fill="none" />

              {/* Gold 5-point Sheriff Star Badge on Left Chest */}
              <g transform="translate(34, 76) scale(0.65)">
                <polygon
                  points="0,-6 1.8,-1.8 6.3,-1.8 2.7,0.9 4.1,5.3 0,2.6 -4.1,5.3 -2.7,0.9 -6.3,-1.8 -1.8,-1.8"
                  fill="#FBBF24"
                  stroke="#D97706"
                  strokeWidth="0.8"
                />
                <circle cx="0" cy="0" r="1.5" fill="#F59E0B" />
              </g>
            </g>
          ) : outfit === 'buzz' ? (
            /* Buzz Lightyear: Space Ranger Armor Suit with Chest Buttons, Wings & Purple Trim */
            <g id="buzz-costume">
              {/* White Suit Base Armor */}
              <path
                d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z"
                fill="#F8FAFC"
              />

              {/* Pop-Out Jetpack Wings behind shoulders (red/white hazard tip) */}
              <polygon points="17,76 25,72 25,82" fill="#55C335" />
              <polygon points="12,77 17,75 17,83 12,81" fill="#DC2626" />
              <polygon points="83,76 75,72 75,82" fill="#55C335" />
              <polygon points="88,77 83,75 83,83 88,81" fill="#DC2626" />

              {/* Lime Green Breastplate */}
              <path
                d="M 26 90 C 26 73 35 69 50 69 C 65 69 74 73 74 90 C 65 92 35 92 26 90 Z"
                fill="#55C335"
              />
              {/* Purple Trim at bottom of armor */}
              <rect x="29" y="88" width="42" height="4" rx="2" fill="#7C3AED" />

              {/* 3 Colored Command Oval Buttons on Right Chest (Blue, Green, Red) */}
              <rect x="58" y="73" width="7" height="3" rx="1.5" fill="#2563EB" />
              <rect x="58" y="78" width="7" height="3" rx="1.5" fill="#16A34A" />
              <rect x="58" y="83" width="7" height="3" rx="1.5" fill="#DC2626" />

              {/* Space Ranger Yellow Triangle Badge on Left Chest */}
              <polygon points="36,73 44,73 40,81" fill="#FBBF24" stroke="#D97706" strokeWidth="0.5" />
              <circle cx="40" cy="76" r="1.5" fill="#1E293B" />
              <ellipse cx="40" cy="76" rx="3.5" ry="0.8" fill="#3B82F6" />

              {/* Red Circular Center Release Button */}
              <circle cx="50" cy="78" r="3" fill="#DC2626" stroke="#991B1B" strokeWidth="0.8" />
              <circle cx="49" cy="77" r="0.8" fill="#FECACA" />

              {/* Purple Neck Collar / Headset Underlay */}
              <ellipse cx="50" cy="68" rx="12" ry="4" fill="#6D28D9" />
            </g>
          ) : outfit === 'jessie' ? (
            /* Jessie Cowgirl: White Shirt with Yellow Embroidered Yoke & Swirls */
            <g id="jessie-costume">
              <path
                d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z"
                fill="#FFFFFF"
              />
              {/* Yellow Western Yoke with red loops */}
              <path
                d="M 26 80 C 35 84 45 76 50 78 C 55 76 65 84 74 80 L 73 68 C 65 67 35 67 27 68 Z"
                fill="#FBBF24"
              />
              <path d="M 31 74 Q 38 78 45 74" fill="none" stroke="#DC2626" strokeWidth="1" />
              <path d="M 55 74 Q 62 78 69 74" fill="none" stroke="#DC2626" strokeWidth="1" />

              {/* Pearl Buttons */}
              <circle cx="50" cy="82" r="1.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.5" />
              <circle cx="50" cy="87" r="1.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.5" />

              {/* Cowhide Chaps / Belt Area */}
              <rect x="25" y="90" width="50" height="5" fill="#78350F" />
              <rect x="43" y="89" width="14" height="6" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="0.8" />
            </g>
          ) : outfit === 'alien' ? (
            /* Pizza Planet Alien Space Suit: Royal Blue with Purple Collar & Saturn Badge */
            <g id="alien-costume">
              <path
                d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z"
                fill="#1E40AF"
              />
              {/* Purple Turtleneck Collar Ring */}
              <ellipse cx="50" cy="68" rx="14" ry="5.5" fill="#7E22CE" stroke="#581C87" strokeWidth="1" />

              {/* Pizza Planet Planet Badge on Left Chest */}
              <g transform="translate(37, 78)">
                <ellipse cx="0" cy="0" rx="6" ry="2.2" fill="none" stroke="#FBBF24" strokeWidth="1.2" transform="rotate(-15)" />
                <circle cx="0" cy="0" r="3.2" fill="#DC2626" />
                <polygon points="1,-1 4,-4 5,-2" fill="#FDE047" />
              </g>

              {/* Dark Navy Belt */}
              <rect x="26" y="90" width="48" height="5" fill="#0F172A" />
              <rect x="46" y="90" width="8" height="5" rx="1" fill="#475569" />
            </g>
          ) : outfit === 'hoodie' ? (
            <g>
              <path
                d="M 24 95 C 24 72 35 68 50 68 C 65 68 76 72 76 95 Z"
                fill={outfitColor}
              />
              <path d="M 44 68 Q 50 74 56 68 Q 50 78 44 68 Z" fill="rgba(0,0,0,0.15)" />
            </g>
          ) : outfit === 'cardigan' ? (
            <g>
              <path
                d="M 24 95 C 24 72 35 68 50 68 C 65 68 76 72 76 95 Z"
                fill={outfitColor}
              />
              <polygon points="45,68 55,68 52,95 48,95" fill="#FFFFFF" opacity="0.85" />
              <line x1="50" y1="72" x2="50" y2="92" stroke="#444" strokeWidth="1" strokeDasharray="3 3" />
            </g>
          ) : outfit === 'flannel' || outfit === 'shirt' ? (
            /* Men's Button-up Flannel / Collared Shirt */
            <g>
              <path
                d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z"
                fill={outfitColor}
              />
              {/* Placket */}
              <rect x="48" y="67" width="4" height="28" fill="rgba(0,0,0,0.15)" />
              <circle cx="50" cy="74" r="1" fill="#FFFFFF" />
              <circle cx="50" cy="81" r="1" fill="#FFFFFF" />
              <circle cx="50" cy="88" r="1" fill="#FFFFFF" />
              {/* Left & Right Collar Tabs */}
              <polygon points="41,67 50,72 45,66" fill="rgba(0,0,0,0.2)" />
              <polygon points="59,67 50,72 55,66" fill="rgba(0,0,0,0.2)" />
            </g>
          ) : outfit === 'jacket' ? (
            /* Men's Denim / Bomber Jacket over Tee */
            <g>
              {/* Inner Tee */}
              <path d="M 38 67 L 62 67 L 62 95 L 38 95 Z" fill="#FFFFFF" />
              {/* Left & Right Jacket Panels */}
              <path d="M 22 95 C 22 70 34 66 43 66 L 43 95 L 22 95 Z" fill={outfitColor} />
              <path d="M 78 95 C 78 70 66 66 57 66 L 57 95 L 78 95 Z" fill={outfitColor} />
              <line x1="43" y1="67" x2="43" y2="95" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
              <line x1="57" y1="67" x2="57" y2="95" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
            </g>
          ) : outfit === 'suit' ? (
            /* Tailored Blazer & Tie */
            <g>
              <path d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z" fill={outfitColor} />
              <polygon points="44,66 56,66 50,82" fill="#FFFFFF" />
              <polygon points="48,72 52,72 51,80 49,80" fill="#2B3A4C" />
              <polygon points="38,67 48,76 43,67" fill="rgba(0,0,0,0.25)" />
              <polygon points="62,67 52,76 57,67" fill="rgba(0,0,0,0.25)" />
            </g>
          ) : outfit === 'dress' ? (
            /* Cozy Dress */
            <g>
              <path d="M 20 95 C 22 68 34 65 50 65 C 66 65 78 68 80 95 Z" fill={outfitColor} />
              <ellipse cx="50" cy="67" rx="11" ry="5" fill="rgba(0,0,0,0.1)" />
            </g>
          ) : outfit === 'overalls' ? (
            /* Cute Overalls */
            <g>
              <path d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z" fill="#EFECE6" />
              <rect x="36" y="74" width="28" height="21" fill={outfitColor} rx="3" />
              <rect x="34" y="66" width="6" height="18" fill={outfitColor} />
              <rect x="60" y="66" width="6" height="18" fill={outfitColor} />
            </g>
          ) : outfit === 'uncle' ? (
            /* Asian Uncle: Pagoda Singlet & Good Morning Towel */
            <g id="uncle-outfit">
              <path d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z" fill={skin} />
              <path d="M 33 95 C 33 72 38 68 50 68 C 62 68 67 72 67 95 Z" fill="#F8F7F4" />
              <path d="M 34 68 Q 50 78 66 68 Q 50 73 34 68 Z" fill="rgba(0,0,0,0.06)" />
              <path d="M 32 66 Q 30 78 34 95 L 42 95 Q 38 78 40 66 Z" fill="#FFFFFF" />
              <line x1="33" y1="88" x2="41" y2="88" stroke="#DC2626" strokeWidth="2" />
            </g>
          ) : outfit === 'batik' ? (
            /* Southeast Asian Heritage Batik Shirt */
            <g id="batik-outfit">
              <path d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z" fill="#1B314B" />
              {/* Batik floral medallions & gold motifs */}
              <circle cx="36" cy="78" r="3.5" fill="#D4AF37" opacity="0.85" />
              <circle cx="64" cy="78" r="3.5" fill="#D4AF37" opacity="0.85" />
              <circle cx="50" cy="88" r="4" fill="#D4AF37" opacity="0.85" />
              <circle cx="50" cy="74" r="2.5" fill="#C5A059" opacity="0.8" />
              <path d="M 33 78 Q 36 73 39 78 Q 36 83 33 78 Z" fill="#E2C974" />
              <path d="M 61 78 Q 64 73 67 78 Q 64 83 61 78 Z" fill="#E2C974" />
              {/* Center Placket & Collar */}
              <line x1="50" y1="67" x2="50" y2="95" stroke="#C5A059" strokeWidth="1.5" />
              <polygon points="40,66 50,73 45,66" fill="#152843" stroke="#D4AF37" strokeWidth="0.6" />
              <polygon points="60,66 50,73 55,66" fill="#152843" stroke="#D4AF37" strokeWidth="0.6" />
            </g>
          ) : outfit === 'oversized_tee' ? (
            /* Modern Urban Streetwear Oversized Graphic Tee */
            <g id="streetwear-tee">
              <path d="M 19 95 C 19 68 32 65 50 65 C 68 65 81 68 81 95 Z" fill="#222222" />
              {/* Ribbed crewneck */}
              <ellipse cx="50" cy="66" rx="13" ry="4" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
              {/* Chest logo box */}
              <rect x="36" y="75" width="13" height="6" rx="1.5" fill="#FAFAFA" />
              <line x1="38" y1="78" x2="47" y2="78" stroke="#111111" strokeWidth="1" />
              <line x1="36" y1="83" x2="49" y2="83" stroke="#EF4444" strokeWidth="0.8" />
            </g>
          ) : outfit === 'linen' ? (
            /* Cozy Asian Cafe Breezy Linen Shirt */
            <g id="linen-shirt">
              <path d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z" fill="#E8E2D5" />
              <polygon points="42,66 50,75 44,67" fill="#D3CBBB" />
              <polygon points="58,66 50,75 56,67" fill="#D3CBBB" />
              <line x1="50" y1="74" x2="50" y2="95" stroke="#BFB5A2" strokeWidth="1.2" />
              <circle cx="50" cy="80" r="1.2" fill="#8C7E6A" />
              <circle cx="50" cy="87" r="1.2" fill="#8C7E6A" />
            </g>
          ) : outfit === 'polo_uncle' ? (
            /* Smart Casual / Neighborhood Polo */
            <g id="polo-outfit">
              <path d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z" fill={outfitColor || "#334155"} />
              <polygon points="38,66 50,74 44,67" fill="rgba(0,0,0,0.2)" />
              <polygon points="62,66 50,74 56,67" fill="rgba(0,0,0,0.2)" />
              <rect x="48" y="67" width="4" height="13" fill="rgba(0,0,0,0.15)" />
              <circle cx="50" cy="71" r="1" fill="#FFFFFF" />
              <circle cx="50" cy="76" r="1" fill="#FFFFFF" />
            </g>
          ) : outfit === 'cheongsam' ? (
            /* Modern Cheongsam / Qipao */
            <g id="cheongsam-outfit">
              <path d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z" fill="#B91C1C" />
              {/* Mandarin Collar */}
              <rect x="42" y="63" width="16" height="5" rx="2.5" fill="#991B1B" />
              {/* Diagonal frog knot / closure across right chest */}
              <path d="M 50 67 Q 58 70 65 77" fill="none" stroke="#FBBF24" strokeWidth="1.5" />
              <circle cx="55" cy="70" r="1.8" fill="#FBBF24" />
              <circle cx="62" cy="75" r="1.8" fill="#FBBF24" />
              <circle cx="37" cy="82" r="3" fill="#FDE68A" opacity="0.8" />
            </g>
          ) : (
            /* Cozy Knit Sweater (Default) */
            <g>
              <path
                d="M 22 95 C 22 70 34 66 50 66 C 66 66 78 70 78 95 Z"
                fill={outfitColor}
              />
              <path
                d="M 38 67 Q 50 72 62 67 Q 50 75 38 67 Z"
                fill="rgba(0,0,0,0.1)"
              />
            </g>
          )}
        </g>

        {/* Neck */}
        <rect x="44" y="60" width="12" height="12" rx="3" fill={skin} />

        {/* Head */}
        <ellipse cx="50" cy="46" rx="24" ry="24" fill={skin} />

        {/* Ears */}
        <ellipse cx="25" cy="48" rx="4" ry="6" fill={skin} />
        <ellipse cx="75" cy="48" rx="4" ry="6" fill={skin} />

        {/* Eyes & Eyebrows */}
        <g id="eyes">
          {currentExpr === 'wink' ? (
            <>
              {/* Left eye open */}
              <circle cx="41" cy="46" r="3.2" fill="var(--text-main)" />
              <circle cx="42.2" cy="44.8" r="1" fill="#FFFFFF" />
              {/* Right eye wink */}
              <path d="M 56 46 Q 61 42 64 46" fill="none" stroke="var(--text-main)" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : currentExpr === 'sleep' ? (
            <>
              <path d="M 36 46 Q 41 49 45 46" fill="none" stroke="var(--text-main)" strokeWidth="2" strokeLinecap="round" />
              <path d="M 55 46 Q 60 49 64 46" fill="none" stroke="var(--text-main)" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            /* Smile / Normal Eyes */
            <>
              <circle cx="41" cy="46" r="3.2" fill="var(--text-main)" />
              <circle cx="42.2" cy="44.8" r="1" fill="#FFFFFF" />
              <circle cx="59" cy="46" r="3.2" fill="var(--text-main)" />
              <circle cx="60.2" cy="44.8" r="1" fill="#FFFFFF" />
            </>
          )}

          {/* Eyebrows */}
          <path d="M 37 40 Q 42 38 46 40" fill="none" stroke={hairColor} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 54 40 Q 58 38 63 40" fill="none" stroke={hairColor} strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* Cheeks / Blush */}
        {(accessory === 'blush' || currentExpr === 'joyful' || accessory === 'glasses') && (
          <>
            <ellipse cx="35" cy="51" rx="4.5" ry="2.5" fill="#E88B88" opacity="0.45" />
            <ellipse cx="65" cy="51" rx="4.5" ry="2.5" fill="#E88B88" opacity="0.45" />
          </>
        )}

        {/* Mouth & Mustache */}
        {(accessory === 'mustache' || accessory === 'uncle_mustache' || outfit === 'uncle') && (
          <path
            d="M 43 52.5 Q 47 50.8 50 52.5 Q 53 50.8 57 52.5 Q 55 54.2 50 53.6 Q 45 54.2 43 52.5 Z"
            fill="#2B2421"
          />
        )}
        {(accessory === 'towel' || accessory === 'good_morning_towel') && outfit !== 'uncle' && (
          <g id="good-morning-towel-acc">
            <path d="M 32 66 Q 30 78 34 95 L 42 95 Q 38 78 40 66 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.5" />
            <line x1="33" y1="88" x2="41" y2="88" stroke="#DC2626" strokeWidth="2" />
          </g>
        )}
        <g id="mouth">
          {currentExpr === 'joyful' ? (
            <path d="M 45 54 Q 50 60 55 54 Q 50 56 45 54" fill="#C25A55" stroke="#873531" strokeWidth="1" strokeLinecap="round" />
          ) : (
            <path d="M 46 54 Q 50 58 54 54" fill="none" stroke="var(--text-main)" strokeWidth="1.8" strokeLinecap="round" />
          )}
        </g>

        {/* Front Hair */}
        {accessory !== 'buzz_hood' && (
          <g id="hair-front">
          {hairStyle === 'buzz' ? (
            /* Clean Men's Buzz / Crew Cut */
            <path
              d="M 28 38 C 26 22 40 18 50 18 C 60 18 74 22 72 38 C 66 32 58 29 50 29 C 42 29 34 32 28 38 Z"
              fill={hairColor}
              opacity="0.95"
            />
          ) : hairStyle === 'sidepart' ? (
            /* Men's Sharp Side Part */
            <g fill={hairColor}>
              <path d="M 26 40 C 24 20 60 16 74 34 C 70 24 56 22 45 23 C 36 25 28 30 26 40 Z" />
              <polygon points="34,22 44,20 46,27 36,29" fill={hairColor} />
            </g>
          ) : hairStyle === 'messy' ? (
            /* Men's Messy Textured Crop */
            <g fill={hairColor}>
              <path d="M 26 42 C 24 20 42 16 50 16 C 62 16 75 20 74 42 C 68 32 60 30 50 31 C 40 31 32 33 26 42 Z" />
              <polygon points="40,18 45,12 48,18" />
              <polygon points="48,17 54,11 58,18" />
              <polygon points="32,20 36,14 40,20" />
            </g>
          ) : hairStyle === 'undercut' ? (
            /* Men's Slick Undercut */
            <g fill={hairColor}>
              <path d="M 28 38 C 28 20 40 15 50 15 C 60 15 72 20 72 38 C 68 28 58 26 50 26 C 42 26 32 28 28 38 Z" />
              <ellipse cx="50" cy="18" rx="20" ry="7" />
            </g>
          ) : hairStyle === 'curls_fade' ? (
            /* Men's Curls Fade */
            <g fill={hairColor}>
              <circle cx="38" cy="19" r="7" />
              <circle cx="50" cy="17" r="8" />
              <circle cx="62" cy="19" r="7" />
              <circle cx="44" cy="24" r="6" />
              <circle cx="56" cy="24" r="6" />
              <path d="M 28 38 C 28 25 40 22 50 22 C 60 22 72 25 72 38 Z" opacity="0.4" />
            </g>
          ) : hairStyle === 'manbun' || hairStyle === 'topbun' ? (
            /* Top Knot / Samurai Bun */
            <>
              <ellipse cx="50" cy="13" rx="10" ry="9" fill={hairColor} />
              <path d="M 26 40 C 26 19 74 19 74 40 C 65 28 35 28 26 40 Z" fill={hairColor} />
            </>
          ) : hairStyle === 'short' ? (
            <path
              d="M 26 42 C 24 22 40 16 50 16 C 65 16 75 22 74 42 C 68 32 58 30 50 31 C 42 31 32 33 26 42 Z"
              fill={hairColor}
            />
          ) : hairStyle === 'bangs' ? (
            <g>
              <path d="M 25 44 C 25 18 75 18 75 44 C 70 30 60 34 50 34 C 40 34 30 30 25 44 Z" fill={hairColor} />
              <path d="M 28 34 Q 40 38 50 36 Q 62 38 72 34" fill="none" stroke={hairColor} strokeWidth="3" />
            </g>
          ) : hairStyle === 'curly' ? (
            <g fill={hairColor}>
              <circle cx="34" cy="21" r="9" />
              <circle cx="50" cy="17" r="10" />
              <circle cx="66" cy="21" r="9" />
              <circle cx="26" cy="34" r="8" />
              <circle cx="74" cy="34" r="8" />
            </g>
          ) : (
            /* Wavy / Default */
            <path
              d="M 25 44 C 25 17 75 17 75 44 C 65 28 52 33 48 33 C 40 33 32 30 25 44 Z"
              fill={hairColor}
            />
          )}
        </g>
        )}

        {/* Accessories */}
        {accessory === 'glasses' && (
          <g stroke="var(--secondary)" strokeWidth="1.8" fill="rgba(255,255,255,0.25)">
            <circle cx="41" cy="46" r="6" />
            <circle cx="59" cy="46" r="6" />
            <line x1="47" y1="46" x2="53" y2="46" />
            <line x1="28" y1="45" x2="35" y2="46" />
            <line x1="65" y1="46" x2="72" y2="45" />
          </g>
        )}

        {accessory === 'beanie' && (
          <path
            d="M 24 34 C 24 16 76 16 76 34 Q 50 31 24 34 Z"
            fill="var(--secondary)"
          />
        )}

        {accessory === 'headphones' && (
          <g>
            <path d="M 22 46 A 28 28 0 0 1 78 46" fill="none" stroke="var(--secondary)" strokeWidth="3" />
            <rect x="20" y="42" width="6" height="12" rx="3" fill="var(--primary-dark)" />
            <rect x="74" y="42" width="6" height="12" rx="3" fill="var(--primary-dark)" />
          </g>
        )}

        {/* Toy Story Accessories */}
        {accessory === 'woody_hat' && (
          /* Woody's Cowboy Hat */
          <g id="woody-hat">
            {/* Curved western brim */}
            <path
              d="M 12 36 C 20 44 80 44 88 36 C 88 28 82 28 68 31 C 56 33 44 33 32 31 C 18 28 12 28 12 36 Z"
              fill="#854D0E"
              stroke="#582C08"
              strokeWidth="1.2"
            />
            {/* Braided leather whipstitch along brim edge */}
            <path
              d="M 14 36 C 22 43 78 43 86 36"
              fill="none"
              stroke="#D4A373"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            {/* Pinched Crown with classic western crease */}
            <path
              d="M 31 32 C 30 14 40 8 46 11 C 50 13 54 11 60 14 C 67 18 69 26 69 32 Z"
              fill="#A16207"
              stroke="#582C08"
              strokeWidth="1.2"
            />
            {/* Dark leather hatband */}
            <path
              d="M 31 32 Q 50 35 69 32"
              fill="none"
              stroke="#451A03"
              strokeWidth="2.5"
            />
          </g>
        )}

        {accessory === 'buzz_hood' && (
          /* Buzz Lightyear Space Ranger Full-Cover Helmet 🚀 */
          <g id="buzz-helmet">
            <defs>
              <radialGradient id="buzzGlassGradient" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
                <stop offset="35%" stopColor="#BAE6FD" stopOpacity="0.25" />
                <stop offset="75%" stopColor="#60A5FA" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.32" />
              </radialGradient>
            </defs>

            {/* Purple cowl framing the head inside */}
            <path
              d="M 23 44 C 23 18 77 18 77 44 C 77 56 72 63 50 64 C 28 63 23 56 23 44 Z"
              fill="#6D28D9"
              opacity="0.94"
            />
            {/* White & slate communication ear pucks */}
            <circle cx="24" cy="46" r="4.5" fill="#FFFFFF" stroke="#9333EA" strokeWidth="1" />
            <circle cx="24" cy="46" r="1.8" fill="#334155" />
            <circle cx="76" cy="46" r="4.5" fill="#FFFFFF" stroke="#9333EA" strokeWidth="1" />
            <circle cx="76" cy="46" r="1.8" fill="#334155" />

            {/* FULL CLEAR VISOR BUBBLE DOME Completely Covering Face */}
            <circle
              cx="50"
              cy="46"
              r="28.5"
              fill="url(#buzzGlassGradient)"
              stroke="#BAE6FD"
              strokeWidth="1.2"
            />

            {/* Glossy Curved Glass Reflection Glare */}
            <path
              d="M 33 28 Q 48 20 65 26"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.75"
            />
            <circle cx="33" cy="28" r="1.6" fill="#FFFFFF" opacity="0.9" />

            {/* Collar Neck Base Ring */}
            <ellipse cx="50" cy="72" rx="23" ry="5.5" fill="#FFFFFF" stroke="#64748B" strokeWidth="1" />
            <ellipse cx="50" cy="71" rx="21" ry="3.5" fill="#55C335" />
            <rect x="47.5" y="69.5" width="5" height="3.5" rx="1.5" fill="#2563EB" />
          </g>
        )}

        {accessory === 'alien_antenna' && (
          /* Pizza Planet Alien Antenna & Pointed Ears */
          <g id="alien-antenna">
            {/* Pointed Lime Green Alien Ears */}
            <polygon points="26,45 10,40 22,53" fill="#84CC16" stroke="#4D7C0F" strokeWidth="1" />
            <polygon points="24,45 13,42 22,50" fill="#BEF264" />
            <polygon points="74,45 90,40 78,53" fill="#84CC16" stroke="#4D7C0F" strokeWidth="1" />
            <polygon points="76,45 87,42 78,50" fill="#BEF264" />

            {/* Center Antenna stalk */}
            <line x1="50" y1="24" x2="50" y2="7" stroke="#84CC16" strokeWidth="3" strokeLinecap="round" />
            <circle cx="50" cy="6" r="4" fill="#A3E635" stroke="#4D7C0F" strokeWidth="1" />
            <circle cx="48.5" cy="4.5" r="1.2" fill="#FFFFFF" />

            {/* Cute 3rd Alien Eye on forehead */}
            <circle cx="50" cy="38" r="3.2" fill="var(--text-main)" />
            <circle cx="51.2" cy="36.8" r="1" fill="#FFFFFF" />
          </g>
        )}

        {/* Floating Zzzzz Effect when Sleeping */}
        {currentExpr === 'sleep' && (
          <g>
            <style>{`
              @keyframes avatarZzz1 {
                0% { transform: translate(0, 0) scale(0.6) rotate(-5deg); opacity: 0; }
                30% { opacity: 0.95; }
                80% { opacity: 0.85; }
                100% { transform: translate(6px, -14px) scale(1.15) rotate(5deg); opacity: 0; }
              }
              @keyframes avatarZzz2 {
                0% { transform: translate(0, 0) scale(0.6) rotate(4deg); opacity: 0; }
                30% { opacity: 0.95; }
                80% { opacity: 0.85; }
                100% { transform: translate(9px, -18px) scale(1.25) rotate(-5deg); opacity: 0; }
              }
              .av-zzz-1 { animation: avatarZzz1 2.5s ease-in-out infinite; transform-origin: 74px 30px; }
              .av-zzz-2 { animation: avatarZzz2 2.5s ease-in-out infinite 1.2s; transform-origin: 82px 18px; }
            `}</style>
            <g className="av-zzz-1">
              <text x="74" y="32" fill="#E2A65C" stroke="#FFFFFF" strokeWidth="0.8" fontSize="11" fontWeight="bold" fontFamily="sans-serif">z</text>
            </g>
            <g className="av-zzz-2">
              <text x="82" y="20" fill="#E2A65C" stroke="#FFFFFF" strokeWidth="0.9" fontSize="15" fontWeight="bold" fontFamily="sans-serif">Z</text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
