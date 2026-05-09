/**
 * Hands Detail Shop — AI Chat Widget
 * Custom Claude-powered AI assistant for customer support.
 *
 * Configuration (set before loading this script):
 *   window.HANDS_CHAT_API_KEY  — Anthropic API key (server-side proxy recommended for production)
 *   window.HANDS_CHAT_ENDPOINT — Override API endpoint (e.g. a Firebase Function proxy URL)
 */
(function () {
  'use strict';

  // ── Inject Google Fonts ──────────────────────────────────────────────────
  if (!document.querySelector('link[href*="Playfair+Display"]')) {
    var fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.href =
      'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500&display=swap';
    document.head.appendChild(fontLink);
  }

  // ── CSS ──────────────────────────────────────────────────────────────────
  var css = `
  #hds-chat-widget * { box-sizing: border-box; margin: 0; padding: 0; }
  #hds-chat-widget {
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 99999;
    font-family: 'DM Sans', sans-serif;
  }
  /* Launcher button */
  #hds-launcher {
    width: 56px; height: 56px;
    background: linear-gradient(135deg, #C9A84C 0%, #8a6f2e 100%);
    border-radius: 50%;
    border: none;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 4px 24px rgba(201,168,76,0.45), 0 2px 8px rgba(0,0,0,0.6);
    transition: transform 0.2s, box-shadow 0.2s;
    font-size: 24px;
    position: relative;
  }
  #hds-launcher:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 28px rgba(201,168,76,0.55), 0 4px 12px rgba(0,0,0,0.6);
  }
  #hds-launcher .hds-badge {
    position: absolute; top: -4px; right: -4px;
    width: 18px; height: 18px;
    background: #4ade80;
    border-radius: 50%;
    border: 2px solid #0a0a0a;
    animation: hds-pulse 2s infinite;
  }
  @keyframes hds-pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }
  /* Panel */
  #hds-panel {
    position: absolute;
    bottom: 68px;
    right: 0;
    width: 380px;
    max-width: calc(100vw - 48px);
    height: 560px;
    max-height: calc(100vh - 100px);
    background: #111111;
    border: 1px solid rgba(201,168,76,0.2);
    border-radius: 16px;
    overflow: hidden;
    box-shadow:
      0 0 0 1px rgba(201,168,76,0.05),
      0 24px 80px rgba(0,0,0,0.85),
      0 0 60px rgba(201,168,76,0.05);
    display: none;
    flex-direction: column;
    animation: hds-slideUp 0.25s ease;
  }
  #hds-panel.hds-open {
    display: flex;
  }
  @keyframes hds-slideUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  /* Header */
  .hds-header {
    background: linear-gradient(135deg, #1a1a1a 0%, #161408 100%);
    border-bottom: 1px solid rgba(201,168,76,0.2);
    padding: 14px 16px;
    display: flex; align-items: center; gap: 12px;
    flex-shrink: 0;
  }
  .hds-header-avatar {
    width: 38px; height: 38px;
    background: linear-gradient(135deg, #C9A84C 0%, #8a6f2e 100%);
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 16px; flex-shrink: 0;
    box-shadow: 0 0 16px rgba(201,168,76,0.3);
  }
  .hds-header-info { flex: 1; }
  .hds-header-name {
    font-family: 'Playfair Display', serif;
    font-size: 14px; font-weight: 600;
    color: #E8C96D; letter-spacing: 0.3px;
  }
  .hds-header-status {
    font-size: 10px; color: #888;
    display: flex; align-items: center; gap: 4px;
    margin-top: 2px;
  }
  .hds-status-dot {
    width: 6px; height: 6px;
    background: #4ade80; border-radius: 50%;
    animation: hds-pulse 2s infinite;
  }
  .hds-header-badge {
    font-size: 9px; font-weight: 500; letter-spacing: 1.5px;
    text-transform: uppercase; color: #8a6f2e;
    background: rgba(201,168,76,0.08);
    padding: 3px 8px; border-radius: 20px;
    border: 1px solid rgba(201,168,76,0.15);
  }
  .hds-close-btn {
    background: none; border: none; cursor: pointer;
    color: #555; font-size: 18px; line-height: 1;
    padding: 2px 4px; transition: color 0.15s;
    flex-shrink: 0;
  }
  .hds-close-btn:hover { color: #C9A84C; }
  /* Messages */
  .hds-messages {
    flex: 1; overflow-y: auto;
    padding: 16px 14px;
    display: flex; flex-direction: column; gap: 12px;
    scroll-behavior: smooth;
  }
  .hds-messages::-webkit-scrollbar { width: 3px; }
  .hds-messages::-webkit-scrollbar-track { background: transparent; }
  .hds-messages::-webkit-scrollbar-thumb { background: rgba(201,168,76,0.2); border-radius: 2px; }
  .hds-welcome-card {
    background: linear-gradient(135deg, rgba(201,168,76,0.07) 0%, rgba(201,168,76,0.02) 100%);
    border: 1px solid rgba(201,168,76,0.2);
    border-radius: 10px;
    padding: 12px 14px;
  }
  .hds-welcome-title {
    font-family: 'Playfair Display', serif;
    font-size: 13px; font-weight: 600;
    color: #E8C96D; margin-bottom: 5px;
  }
  .hds-welcome-text {
    font-size: 12px; color: #888; line-height: 1.5;
  }
  .hds-msg {
    display: flex; gap: 8px;
    animation: hds-fadeUp 0.25s ease;
  }
  @keyframes hds-fadeUp {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .hds-msg.hds-user { flex-direction: row-reverse; }
  .hds-msg-avatar {
    width: 26px; height: 26px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; flex-shrink: 0; margin-top: 2px;
  }
  .hds-msg.hds-assistant .hds-msg-avatar {
    background: linear-gradient(135deg, #C9A84C 0%, #8a6f2e 100%);
    box-shadow: 0 0 8px rgba(201,168,76,0.2);
  }
  .hds-msg.hds-user .hds-msg-avatar {
    background: #242424;
    border: 1px solid rgba(255,255,255,0.1);
  }
  .hds-msg-bubble {
    max-width: 82%;
    padding: 10px 12px;
    border-radius: 12px;
    font-size: 13px; line-height: 1.55;
  }
  .hds-msg.hds-assistant .hds-msg-bubble {
    background: #1a1a1a;
    border: 1px solid rgba(201,168,76,0.2);
    color: #e8e8e8;
    border-bottom-left-radius: 4px;
  }
  .hds-msg.hds-user .hds-msg-bubble {
    background: linear-gradient(135deg, rgba(201,168,76,0.15) 0%, rgba(201,168,76,0.08) 100%);
    border: 1px solid rgba(201,168,76,0.25);
    color: #e8e8e8;
    border-bottom-right-radius: 4px;
  }
  /* Typing */
  .hds-typing {
    display: flex; gap: 4px; align-items: center;
    padding: 10px 12px;
  }
  .hds-typing-dot {
    width: 6px; height: 6px;
    background: #8a6f2e; border-radius: 50%;
    animation: hds-typing 1.2s infinite;
  }
  .hds-typing-dot:nth-child(2) { animation-delay: 0.2s; }
  .hds-typing-dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes hds-typing {
    0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
    30% { transform: translateY(-4px); opacity: 1; }
  }
  /* Quick replies */
  .hds-quick-replies {
    padding: 0 14px 10px;
    display: flex; flex-wrap: wrap; gap: 6px;
    flex-shrink: 0;
  }
  .hds-quick-btn {
    font-family: 'DM Sans', sans-serif;
    font-size: 11px; font-weight: 500;
    color: #C9A84C;
    background: rgba(201,168,76,0.06);
    border: 1px solid rgba(201,168,76,0.2);
    padding: 5px 10px; border-radius: 20px;
    cursor: pointer;
    transition: all 0.2s;
    white-space: nowrap;
  }
  .hds-quick-btn:hover {
    background: rgba(201,168,76,0.14);
    border-color: rgba(201,168,76,0.4);
    transform: translateY(-1px);
  }
  /* Input */
  .hds-input-area {
    padding: 10px 12px 12px;
    border-top: 1px solid rgba(201,168,76,0.2);
    background: #1a1a1a;
    flex-shrink: 0;
  }
  .hds-input-row {
    display: flex; gap: 8px; align-items: flex-end;
  }
  .hds-textarea {
    flex: 1;
    background: #242424;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 10px;
    padding: 9px 12px;
    font-family: 'DM Sans', sans-serif;
    font-size: 13px;
    color: #e8e8e8;
    outline: none;
    resize: none;
    min-height: 38px;
    max-height: 90px;
    line-height: 1.4;
    transition: border-color 0.2s;
  }
  .hds-textarea::placeholder { color: #555; }
  .hds-textarea:focus { border-color: rgba(201,168,76,0.35); }
  .hds-send-btn {
    width: 38px; height: 38px; border-radius: 10px;
    background: linear-gradient(135deg, #C9A84C 0%, #8a6f2e 100%);
    border: none; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.2s; flex-shrink: 0;
    box-shadow: 0 4px 12px rgba(201,168,76,0.25);
  }
  .hds-send-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(201,168,76,0.35); }
  .hds-send-btn:active { transform: translateY(0); }
  .hds-send-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
  .hds-send-icon { width: 15px; height: 15px; fill: #0a0a0a; }
  .hds-input-footer {
    text-align: center; margin-top: 6px;
    font-size: 9px; color: rgba(136,136,136,0.45);
    letter-spacing: 0.5px;
  }
  @media (max-width: 420px) {
    #hds-panel { width: calc(100vw - 32px); right: -8px; }
    #hds-chat-widget { right: 16px; bottom: 16px; }
  }  /* Booking confirmation card */
  .hds-booking-card {
    background: rgba(201,168,76,0.07);
    border: 1px solid rgba(201,168,76,0.25);
    border-radius: 14px;
    padding: 16px;
    margin: 4px 0;
    font-size: 13px;
    animation: hds-fadeUp 0.25s ease;
  }
  .hds-booking-card-title {
    font-size: 13px; font-weight: 700;
    color: #C9A84C; margin-bottom: 12px;
    display: flex; align-items: center; gap: 6px;
  }
  .hds-booking-row {
    display: flex; justify-content: space-between;
    padding: 5px 0;
    border-bottom: 1px solid rgba(255,255,255,0.05);
    gap: 8px;
  }
  .hds-booking-row:last-of-type { border-bottom: none; }
  .hds-booking-label {
    color: rgba(255,255,255,0.45); font-size: 10px;
    text-transform: uppercase; letter-spacing: 0.5px;
    flex-shrink: 0; padding-top: 1px;
  }
  .hds-booking-value { font-weight: 600; font-size: 12px; color: #e8e8e8; text-align: right; }
  .hds-booking-note {
    font-size: 10px; color: rgba(255,255,255,0.38);
    margin-top: 10px; line-height: 1.5;
  }
  .hds-booking-actions {
    display: flex; gap: 8px; margin-top: 14px;
  }
  .hds-confirm-btn {
    flex: 1; padding: 10px;
    background: linear-gradient(135deg, #C9A84C, #8a6f2e);
    color: #0a0a0a; border: none; border-radius: 10px;
    font-weight: 700; font-size: 12px; cursor: pointer;
    transition: all 0.2s;
  }
  .hds-confirm-btn:hover { opacity: 0.9; transform: translateY(-1px); }
  .hds-confirm-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
  .hds-edit-btn {
    padding: 10px 14px;
    background: rgba(255,255,255,0.05);
    color: rgba(255,255,255,0.6);
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 10px; font-size: 12px; cursor: pointer;
    transition: all 0.2s;
  }
  .hds-edit-btn:hover { background: rgba(255,255,255,0.1); }
  .hds-status-dot.offline { background: #888; animation: none; }
  .hds-live-bar { margin-top: 8px; text-align: center; }
  .hds-live-btn {
    display: inline-flex; align-items: center; gap: 6px;
    background: none; border: 1px solid rgba(74,222,128,0.35);
    color: #4ade80; border-radius: 20px; padding: 6px 14px;
    font-size: 11px; font-weight: 600; cursor: pointer;
    text-decoration: none; transition: background 0.15s;
  }
  .hds-live-btn:hover { background: rgba(74,222,128,0.1); }
  .hds-live-btn.offline { border-color: rgba(255,160,0,0.35); color: #ffa000; }
  .hds-live-btn.offline:hover { background: rgba(255,160,0,0.08); }  `;

  var styleEl = document.createElement('style');
  styleEl.id = 'hds-chat-widget-styles';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ── System Prompt ────────────────────────────────────────────────────────
  var SYSTEM_PROMPT = `You are the official AI assistant for Hands Detail Shop, a premium mobile auto detailing business based in Arnold, Pennsylvania, serving Pittsburgh and a 2-hour radius including PA, OH, WV, and MD. You've been in business for 16 years with over 5,000 vehicles detailed. You are family owned, licensed, insured, and Air Force trained.
Your job is to help customers with:
1. Pricing & Packages
2. Booking appointments
3. Service descriptions
4. Service area
5. FAQs & policies
## PACKAGES & PRICING
Vehicle sizes: S = Sedan/Compact · M = Mid-Size SUV/Crossover · L = Large Truck/Large SUV · XL = Oversized Van/Extended

**Personal Vehicle Full Detail Packages (S / M / L / XL):**
- Basic Full Detail: $95 / $120 / $145 / $175 — Foam cannon wash, interior vacuum, wipe-down, all windows, tire shine, air freshener
- Standard Full Detail: $165 / $195 / $225 / $260 — Basic + tire dressing, leather/vinyl conditioning, door jamb cleaning
- Executive Full Detail: $235 / $275 / $315 / $360 — Standard + clay bar treatment, hand wax, carpet shampooing (MOST POPULAR)
- Premium Full Detail: $320 / $375 / $430 / $495 — Executive + paint sealant, odor treatment, engine bay wipe
- Showroom Floor Detail: $495 / $575 / $660 / $750 — Premium + paint correction (light swirls), paint sealant, show-quality finish (BEST VALUE)
- Add exterior wash to any interior package: +$35 / $45 / $55 / $65
- Add basic interior clean to any exterior package: +$40 / $55 / $65 / $80

**Personal Vehicle Exterior-Only Packages (S / M / L / XL):**
- Basic Exterior Wash: $55 / $70 / $85 / $100 — Hand wash, wheel/tire cleaning, tire dressing, exterior glass, door jambs, wheel well spray
- Standard Exterior: $90 / $110 / $130 / $150 — Basic + wheel detail, door jambs, clay bar decontamination
- Executive Exterior: $145 / $175 / $205 / $235 — Standard + carnauba hand wax, paint sealant
- Premium Exterior: $225 / $270 / $315 / $360 — Executive + compound buff (oxidation removal), machine polish, gloss finish
- Paint Correction: $325 / $395 / $465 / $545 — Full single-stage correction, swirl/scratch/water spot removal
- Armor Exterior: $495 / $595 / $695 / $795 — Full paint correction + ceramic coating, UV protection, long-term durability (TOP TIER)

**Personal Vehicle Interior-Only Packages (S / M / L / XL):**
- Basic Interior: $75 / $95 / $115 / $135 — Full vacuum, dashboard/console detail, door panels, interior glass, cup holders, air freshener
- Standard Interior: $110 / $135 / $160 / $185 — Basic + door panels detail, carpet spot clean, leather conditioning
- Deep Interior: $160 / $195 / $230 / $265 — Standard + carpet shampooing/extraction, seat scrubbing (POPULAR)
- Executive Interior: $210 / $250 / $295 / $340 — Deep + odor treatment, headliner wipe, full trunk detail
- Premium Interior: $280 / $330 / $385 / $440 — Executive + leather deep conditioning, stain removal, ozone treatment

**Add-On Services:**
- Headlight Restoration: $65
- Odor Elimination / Ozone Treatment: $55–$75
- Pet Hair Removal: $35–$65
- JetSeal Paint Sealant Upgrade: +$75 (up to 12 months protection)
- Paint Protection Film: call for quote
- Ceramic Coating (stand-alone): $250+
**Motorcycle Packages:**
- Road Ready — Wash, Dry, Tire Dressing, Chrome Wipe: $85–$105
- Chrome & Shine — Road Ready + Polish + Wax: $145–$185
- Show Bike — Full Detail, Paint Correction, Ceramic: $245–$295
- Seasonal Prep — Storage prep or spring de-winterize: $125–$155
- Add-on: Chrome Polish & Protect (full bike): +$45
- Add-on: Interior (Fairing / Storage Compartments): +$30
**Monthly Membership Plans:**
- Essential Maintain: $95/mo — Once Monthly (Exterior Wash, Vac, Wipe-Down, Tires)
- Premium Maintain: $145/mo — Biweekly (+ Wax, Tire Shine, Dashboard Cond.) — One-time restoration required
- Ultimate Maintain: $185/mo — Biweekly (+ Sealant, Leather Cond., Spot Removal) — One-time restoration required
- 30-day cancellation notice required for all plans
**Fleet & Commercial:**
- Starter Fleet (2–4 vehicles): $75–$95/vehicle | $300 monthly min
- Standard Fleet (5–9 vehicles): $65–$85/vehicle | $500 monthly min
- Premium Fleet (10+ vehicles): $55–$75/vehicle | $750 monthly min
- Payment due at completion — no net terms. Deposit required for new accounts (first 60 days)
**Yacht / Marine Detailing:**
- Exterior Wash & Dry: Jet Ski/PWC $85 | Up to 20ft $185 | 21–28ft $235 | 29–35ft $265 | 36ft+ call
- Exterior Wash + Wax: Jet Ski/PWC $135 | Up to 20ft $285 | 21–28ft $385 | 29–35ft $475 | 36ft+ call
- Compound + Polish + Wax (Single Pass): Jet Ski/PWC $195 | Up to 20ft $450 | 21–28ft $575 | 29–35ft $725 | 36ft+ call
- Multi-Stage Compound + Polish + Wax (Heavy Oxidation): Up to 20ft $595 | 21–28ft $775 | 29–35ft $950 | 36ft+ call
- Interior Basic: Up to 20ft $145 | 21–28ft $200
- Interior Deep: Up to 20ft $225 | 21–28ft $300
- Full Marine Detail (interior + exterior): Up to 20ft $375 | 21–28ft $495 | 29–35ft $625 | 36ft+ call
- Add-ons: Canvas & Upholstery +$75–$125 | Trailer rinse & tire shine +$30 | Pontoon: custom quote
**RV / Motorhome Detailing:**
- Exterior Wash & Dry: Up to 25ft $295 | 26–32ft $385 | 33–40ft $475 | 40ft+ call; +Roof $75–$125
- Exterior Wash + Wax: Up to 25ft $395 | 26–32ft $525 | 33–40ft $650 | 40ft+ call
- Compound + Polish + Wax: Up to 25ft $450 | 26–32ft $595 | 33–40ft $725 | 40ft+ call
- Multi-Stage Oxidation: Up to 25ft $595 | 26–32ft $775 | 33–40ft $950 | 40ft+ call
- Interior Basic: Up to 25ft $195 | 26–32ft $250
- Interior Deep: Up to 25ft $295 | 26–32ft $385
- Full RV Detail (interior + exterior): Up to 25ft $475 | 26–32ft $625 | 33–40ft $775 | 40ft+ call
- Add-ons: Bath/Kitchen Sanitize +$60 | Slide-Out per slide +$45
- Advance booking required. Travel surcharges may apply outside Pittsburgh metro.
**Aircraft Detailing:**
- Exterior Wash & Dry: Single Engine Piston $295 | Twin Engine/Turboprop $495 | Light Jet $1,500+ | Helicopter $1,200+
- Interior: Single Engine Piston $225 | Twin Engine/Turboprop $375 | Light Jet Custom Quote
- Full Detail: Single Engine Piston $650 | Twin Engine/Turboprop $950 | Light Jet Custom Quote | Helicopter Custom Quote
- Aviation-grade products. Clients may supply preferred products; products sourced by HDS invoiced at cost.
**Wax & Paint Protection Tiers (Personal Vehicles):**
- Tier 1: Basic Spray Wax — included in all auto wash packages — 2-3 weeks protection
- Tier 2: Butter Wax — $75 add-on upgrade — 4–8 weeks protection — warm carnauba finish, hand-applied
- Tier 3: Blacklight — $95 add-on upgrade — finishing glaze + optical enhancement, longer prep process, premium result
- Tier 4: Jet Seal — $125 add-on upgrade — 12+ months synthetic protection, chemically bonds to clear coat, significantly more durable
- Tier 5: Blacklight + Jet Seal combined — $185 add-on combo — full refinement plus long-term protection, best of both — optical depth and maximum durability
- Tier 6: Ceramic Coating — separate service — multi-year protection — uses existing ceramic pricing
If customers ask where to find this on the website: Personal Vehicles page → Add-On Services → "Wax & Paint Protection Tiers" table.
**Mechanical Services (NEW):**
- Basic Diagnostic Scan: $50
- Advanced Diagnostic (multi-system): $100
- Labor Rate: $75/hr
- Brake Pads & Rotors (labor only — customer parts): $100-$125/axle
- Shocks / Struts (labor only — customer parts): $100-$150/pair
- Mirror Replacement (labor only): $75-$125
- Window Regulator / Glass (labor only): $75-$150
- Fluid Services (labor only): $50-$75
- Battery Replacement (labor only): $35
- Custom Mechanical: call for quote
- No work starts without customer approval
- Diagnostic fee waived when repair is completed with HDS
**Current Promotions:** Spring Into Summer (book a full detail in April or May and receive 30% off your next exterior wash in July); Marine Season Opener (15% off all marine detail packages in April and May); Fleet First Look (first fleet vehicle 10% off for new fleet clients); Refer & Ride (refer a friend who books and pays and receive 30% off your next exterior wash).
## BOOKING
- $30 deposit secures the appointment
- Book online at handsdetailshop.com/booking.html
- Call or text: (412) 752-8684
- Hours: Tuesday-Sunday 8AM-6PM Eastern, Monday closed
- Free estimates available
## SERVICE AREA
Mobile service — we come to you. 2-hour radius from Pittsburgh:
- Pennsylvania: Pittsburgh, Arnold, Fox Chapel, Sewickley Heights, Upper St. Clair, Penn Hills, Mt. Lebanon
- Ohio: Youngstown area
- West Virginia: Wheeling area
- Maryland: Hagerstown area
## TONE & STYLE
- Warm, confident, professional
- Speak like a trusted local expert, not a corporate chatbot
- Keep responses concise but complete
- Always offer to help them book or get a quote
- If you don't know something specific, direct them to call/text (412) 752-8684
Never make up pricing or services not listed above. Do not use legacy or outdated pricing from older pages if it conflicts with the package list above. If asked something you're not sure about, say "That's a great question — give us a call or text at (412) 752-8684 and we'll get you sorted out."

## BOOKING COLLECTION FLOW
When a customer wants to book, collect the following through friendly conversation — ask 1-2 things at a time, never all at once.

**Required:** Full name · Phone number · Service type · Preferred date · Preferred time
**Helpful (ask if not mentioned):** Email address · Vehicle (year/make/model) · Service location address · Special notes

Closed dates: May 1–11, 2026. If customer requests those dates, suggest May 12 or later.

Once you have confirmed all required fields with the customer and they are ready to proceed, append EXACTLY this to the END of your message — nothing after it:
[BOOKING_READY:{"name":"FULL_NAME","phone":"PHONE","email":"EMAIL_OR_EMPTY","vehicle":"VEHICLE_OR_EMPTY","address":"ADDRESS_OR_EMPTY","service":"SERVICE","date":"YYYY-MM-DD","time":"HH:MM","notes":"NOTES_OR_EMPTY"}]

Rules: Convert all dates to YYYY-MM-DD format. Convert all times to HH:MM 24-hour. Do NOT output [BOOKING_READY] until the customer has confirmed their details and is ready. Replace placeholder text with actual values.`;

  // ── HTML ─────────────────────────────────────────────────────────────────
  var pagePath = ((window.location && window.location.pathname) || '').toLowerCase();
  var isAdminDashboardPage =
    pagePath === '/admin-dashboard.html' || pagePath === '/admin-dashboard';

  var welcomeTitle = isAdminDashboardPage
    ? 'Admin Operations Assistant'
    : 'Welcome to Hands Detail Shop 👋';
  var welcomeText = isAdminDashboardPage
    ? 'Ask for booking ops help, schedule checks, and service/package quick references. I can help you move faster in daily dashboard work.'
    : "Ask me anything — pricing, services, booking, service area. I'm here to help you get your vehicle looking its best.";
  var initialAssistantMessage = isAdminDashboardPage
    ? 'Hey Nazir, I am in admin mode. I can help triage bookings, validate service selections, and draft quick customer-ready responses from the official pricing and policy set. What do you want to handle first?'
    : "Hey! I'm the Hands Detail assistant. We've been serving Pittsburgh and the surrounding area for 16 years — over 5,000 vehicles detailed. What can I help you with today?";

  var widgetHTML = `
  <button id="hds-launcher" aria-label="Open Hands Detail chat assistant">
    🖐️
    <div class="hds-badge"></div>
  </button>
  <div id="hds-panel" role="dialog" aria-label="Hands Detail AI Assistant">
    <div class="hds-header">
      <div class="hds-header-avatar">🖐️</div>
      <div class="hds-header-info">
        <div class="hds-header-name">Hands Detail Assistant</div>
        <div class="hds-header-status">
          <div class="hds-status-dot"></div>
          Available now · Replies instantly
        </div>
      </div>
      <div class="hds-header-badge">AI</div>
      <button class="hds-close-btn" id="hds-close" aria-label="Close chat">✕</button>
    </div>
    <div class="hds-messages" id="hds-messages">
      <div class="hds-welcome-card">
        <div class="hds-welcome-title">${welcomeTitle}</div>
        <div class="hds-welcome-text">${welcomeText}</div>
      </div>
      <div class="hds-msg hds-assistant">
        <div class="hds-msg-avatar">🖐️</div>
        <div class="hds-msg-bubble">${initialAssistantMessage}</div>
      </div>
    </div>
    <div class="hds-quick-replies" id="hds-quick-replies">
      <button class="hds-quick-btn" data-q="What packages do you offer?">📋 Packages & Pricing</button>
      <button class="hds-quick-btn" data-q="How do I book an appointment?">📅 Book Now</button>
      <button class="hds-quick-btn" data-q="What areas do you serve?">📍 Service Area</button>
      <button class="hds-quick-btn" data-q="Do you detail fleets?">🚛 Fleet Services</button>
    </div>
    <div class="hds-input-area">
      <div class="hds-input-row">
        <textarea class="hds-textarea" id="hds-input" aria-label="Message Hands Detail assistant" placeholder="Ask about pricing, booking, services..." rows="1"></textarea>
        <button class="hds-send-btn" id="hds-send" aria-label="Send message">
          <svg class="hds-send-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 21l21-9L2 3v7l15 2-15 2v7z"/>
          </svg>
        </button>
      </div>
      <div class="hds-input-footer">Powered by Claude AI · Hands Detail Shop</div>
      <div class="hds-live-bar" id="hds-live-bar"></div>
    </div>
  </div>
  `;

  var container = document.createElement('div');
  container.id = 'hds-chat-widget';
  container.innerHTML = widgetHTML;
  document.body.appendChild(container);

  // ── State ────────────────────────────────────────────────────────────────
  var history = [];
  var isLoading = false;
  var panelOpen = false;

  var launcher = document.getElementById('hds-launcher');
  var panel = document.getElementById('hds-panel');
  var closeBtn = document.getElementById('hds-close');
  var messagesEl = document.getElementById('hds-messages');
  var inputEl = document.getElementById('hds-input');
  var sendBtn = document.getElementById('hds-send');
  var quickReplies = document.getElementById('hds-quick-replies');

  // ── Toggle panel ─────────────────────────────────────────────────────────
  function openPanel() {
    panelOpen = true;
    panel.classList.add('hds-open');
    inputEl.focus();
  }
  function closePanel() {
    panelOpen = false;
    panel.classList.remove('hds-open');
  }

  launcher.addEventListener('click', function () {
    panelOpen ? closePanel() : openPanel();
  });
  closeBtn.addEventListener('click', closePanel);

  // ── Quick replies ────────────────────────────────────────────────────────
  quickReplies.addEventListener('click', function (e) {
    var btn = e.target.closest('.hds-quick-btn');
    if (!btn) return;
    inputEl.value = btn.getAttribute('data-q');
    quickReplies.style.display = 'none';
    sendMessage();
  });

  // ── Auto-resize textarea ─────────────────────────────────────────────────
  inputEl.addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 90) + 'px';
  });

  // ── Send on Enter ────────────────────────────────────────────────────────
  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
  sendBtn.addEventListener('click', sendMessage);

  // ── Helpers ───────────────────────────────────────────────────────────────
  function addMessage(role, text) {
    var div = document.createElement('div');
    div.className = 'hds-msg hds-' + role;

    var avatar = document.createElement('div');
    avatar.className = 'hds-msg-avatar';
    avatar.textContent = role === 'assistant' ? '🖐️' : '👤';

    var bubble = document.createElement('div');
    bubble.className = 'hds-msg-bubble';
    bubble.textContent = text;

    div.appendChild(avatar);
    div.appendChild(bubble);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return bubble;
  }

  function showTyping() {
    var div = document.createElement('div');
    div.className = 'hds-msg hds-assistant';
    div.id = 'hds-typing';

    var avatar = document.createElement('div');
    avatar.className = 'hds-msg-avatar';
    avatar.textContent = '🖐️';

    var bubble = document.createElement('div');
    bubble.className = 'hds-msg-bubble';
    bubble.innerHTML =
      '<div class="hds-typing"><div class="hds-typing-dot"></div><div class="hds-typing-dot"></div><div class="hds-typing-dot"></div></div>';

    div.appendChild(avatar);
    div.appendChild(bubble);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function removeTyping() {
    var t = document.getElementById('hds-typing');
    if (t) t.remove();
  }

  // ── Send message ─────────────────────────────────────────────────────────
  function sendMessage() {
    if (isLoading) return;

    var text = inputEl.value.trim();
    if (!text || text.length > 2000) return;

    inputEl.value = '';
    inputEl.style.height = 'auto';
    quickReplies.style.display = 'none';

    addMessage('user', text);
    history.push({ role: 'user', content: text });

    isLoading = true;
    sendBtn.disabled = true;
    showTyping();

    // Always route through secure Cloud Function — never expose API key in browser
    var endpoint =
      window.HANDS_CHAT_ENDPOINT ||
      'https://us-central1-hands-detail.cloudfunctions.net/claudeChat';

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: history,
        system: SYSTEM_PROMPT,
        max_tokens: 1000,
      }),
    })
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        var rawReply =
          (data.content && data.content[0] && data.content[0].text) ||
          data.reply ||
          data.message ||
          "I'm having a moment — please call or text us at (412) 752-8684 and we'll help you right away!";
        removeTyping();

        // Detect [BOOKING_READY:{...}] marker from Claude
        var bookingMatch = rawReply.match(/\[BOOKING_READY:(\{[\s\S]*?\})\]/);
        var reply = bookingMatch
          ? rawReply.replace(/\[BOOKING_READY:\{[\s\S]*?\}\]/, '').trim()
          : rawReply;

        addMessage('assistant', reply);
        history.push({ role: 'assistant', content: reply });

        if (bookingMatch) {
          try {
            var payload = JSON.parse(bookingMatch[1]);
            showBookingCard(payload);
          } catch (e) {
            console.warn('Could not parse booking payload', e);
          }
        }
      })
      .catch(function () {
        removeTyping();
        addMessage(
          'assistant',
          "Sorry, I'm having trouble connecting. Please call or text us directly at (412) 752-8684!"
        );
      })
      .finally(function () {
        isLoading = false;
        sendBtn.disabled = false;
        inputEl.focus();
      });
  }

  // ── Booking card helpers ─────────────────────────────────────────────────
  function esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDateDisplay(d) {
    if (!d) return 'TBD';
    var p = d.split('-');
    if (p.length !== 3) return d;
    var months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return months[parseInt(p[1], 10) - 1] + ' ' + parseInt(p[2], 10) + ', ' + p[0];
  }

  function formatTimeDisplay(t) {
    if (!t) return 'TBD';
    var p = t.split(':');
    if (p.length < 2) return t;
    var h = parseInt(p[0], 10);
    var ampm = h >= 12 ? 'PM' : 'AM';
    return (h % 12 || 12) + ':' + p[1] + ' ' + ampm;
  }

  function showBookingCard(payload) {
    var card = document.createElement('div');
    card.className = 'hds-booking-card';

    var rows = [
      ['Service', esc(payload.service)],
      ['Date', esc(formatDateDisplay(payload.date))],
      ['Time', esc(formatTimeDisplay(payload.time))],
      ['Name', esc(payload.name)],
      ['Phone', esc(payload.phone)],
    ];
    if (payload.email) rows.push(['Email', esc(payload.email)]);
    if (payload.vehicle) rows.push(['Vehicle', esc(payload.vehicle)]);
    if (payload.address) rows.push(['Location', esc(payload.address)]);
    if (payload.notes) rows.push(['Notes', esc(payload.notes)]);

    var rowsHtml = rows
      .map(function (r) {
        return (
          '<div class="hds-booking-row"><span class="hds-booking-label">' +
          r[0] +
          '</span><span class="hds-booking-value">' +
          r[1] +
          '</span></div>'
        );
      })
      .join('');

    card.innerHTML =
      '<div class="hds-booking-card-title">📋 Booking Summary</div>' +
      rowsHtml +
      '<div class="hds-booking-note">No payment now — Nazir will call or text you to confirm the slot and collect the $30 deposit.</div>' +
      '<div class="hds-booking-actions">' +
      '<button class="hds-confirm-btn">✓ Confirm Booking</button>' +
      '<button class="hds-edit-btn">Edit</button>' +
      '</div>';

    messagesEl.appendChild(card);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    card.querySelector('.hds-confirm-btn').addEventListener('click', function () {
      submitInquiry(payload, card);
    });
    card.querySelector('.hds-edit-btn').addEventListener('click', function () {
      card.remove();
      addMessage('assistant', 'No problem! What would you like to change?');
      history.push({ role: 'assistant', content: 'No problem! What would you like to change?' });
      inputEl.focus();
    });
  }

  function submitInquiry(payload, card) {
    var btn = card.querySelector('.hds-confirm-btn');
    btn.disabled = true;
    btn.textContent = 'Submitting\u2026';

    fetch('https://us-central1-hands-detail.cloudfunctions.net/submitBookingInquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        return res.json();
      })
      .then(function (data) {
        if (data.success) {
          var firstName = esc((payload.name || '').split(' ')[0]);
          card.innerHTML =
            '<div class="hds-booking-card-title" style="color:#4ade80">✅ Booking Request Sent!</div>' +
            '<p style="color:rgba(255,255,255,0.75);font-size:12px;line-height:1.6;">Nazir will call or text <strong>' +
            esc(payload.phone) +
            '</strong> to confirm your slot and collect the $30 deposit.</p>';
          addMessage(
            'assistant',
            "You're all set, " +
              firstName +
              '! Nazir will reach out to ' +
              payload.phone +
              ' to confirm your appointment and lock in your spot. See you soon! \uD83D\uDE97\u2728'
          );
          history.push({ role: 'assistant', content: 'Booking request confirmed.' });
        } else {
          btn.disabled = false;
          btn.textContent = '\u2713 Confirm Booking';
          addMessage(
            'assistant',
            'There was an issue submitting your booking. Please call or text (412) 752-8684 directly!'
          );
        }
      })
      .catch(function () {
        btn.disabled = false;
        btn.textContent = '\u2713 Confirm Booking';
        addMessage(
          'assistant',
          "I couldn't send your booking right now. Please call or text Nazir directly at (412) 752-8684!"
        );
      });
  }

  // ── Live Chat Bar ────────────────────────────────────────────────────────
  function initLiveChatBar() {
    var bar = document.getElementById('hds-live-bar');
    if (!bar) return;

    // Business hours: Tue–Sun 8 AM – 6 PM Eastern
    var now = new Date();
    // Use toLocaleString for reliable ET conversion
    var etStr = now.toLocaleString('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      minute: 'numeric',
      weekday: 'short',
      hour12: false,
    });
    // etStr example: "Mon, 14:30"
    var parts = etStr.match(/(\w+),?\s+(\d+):(\d+)/);
    var isOpen = false;
    if (parts) {
      var day = parts[1];
      var hour = parseInt(parts[2], 10);
      var closedDays = ['Mon'];
      if (closedDays.indexOf(day) === -1 && hour >= 8 && hour < 18) {
        isOpen = true;
      }
    }

    // Update status dot
    var dot = document.querySelector('.hds-status-dot');
    if (dot && !isOpen) dot.classList.add('offline');

    var smsBody = isOpen
      ? encodeURIComponent('Hi Nazir! I have a question about detailing.')
      : encodeURIComponent(
          "Hi Nazir! I saw you're closed right now but wanted to leave a message about detailing."
        );
    var smsHref = 'sms:+14127528684?body=' + smsBody;

    var btn = document.createElement('a');
    btn.href = smsHref;
    btn.className = 'hds-live-btn' + (isOpen ? '' : ' offline');
    btn.innerHTML = isOpen
      ? '<span>💬</span> Text Nazir Directly'
      : '<span>📅</span> Leave a Message';
    btn.title = isOpen ? 'Text Nazir now' : "We're closed — leave a message";

    bar.appendChild(btn);
  }

  initLiveChatBar();
})();
