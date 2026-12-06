// ========================================================
// MUMBAI LOCAL TRANSIT & ATTRACTIONS - APPLICATION LOGIC
// 100% FUNCTIONAL INTERACTIVE DASHBOARD, SCAM SHIELD & COACH ALIGNER
// ========================================================

document.addEventListener('DOMContentLoaded', () => {
  const data = window.mumbaiTransitData;
  if (!data) {
    console.error('mumbaiTransitData not found!');
    return;
  }

  // App State
  const state = {
    selectedLine: 'all',
    searchQuery: '',
    selectedCategory: 'all',
    activeModalPlace: null,
    // Calculator state
    calcDistance: 2.5,
    calcPassengers: 4,
    calcIsSouthMumbai: false,
    calcIsNight: false,
    // Scam Shield Auditor state
    shieldMode: 'auto', // 'auto' | 'taxi'
    shieldKm: 3.5,
    shieldCharged: 65,
    shieldNight: false,
    // Curated Trails
    activeTrailIndex: 0,
    // Coach Aligner
    selectedCoachStation: 'dadar',
    selectedCoachGoalId: 'dadar-cr-interchange',
    // Analytics Filter
    analyticsLineFilter: 'all'
  };

  // DOM Elements
  const stationsGrid = document.getElementById('stations-grid');
  const searchInput = document.getElementById('search-input');
  const lineBtns = document.querySelectorAll('.line-btn');
  const catBtns = document.querySelectorAll('.cat-btn');
  const totalStationsEl = document.getElementById('total-stations-count');
  const totalPlacesEl = document.getElementById('total-places-count');
  const toastContainer = document.getElementById('toast-container');

  // Modal Elements
  const modalOverlay = document.getElementById('place-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  // SOS Emergency Modal Elements
  const sosModal = document.getElementById('sos-modal');
  const openSosBtn = document.getElementById('open-sos-modal-btn');
  const closeSosBtn = document.getElementById('close-sos-modal-btn');

  // Calculator Elements
  const calcDistInput = document.getElementById('calc-distance');
  const calcDistVal = document.getElementById('calc-dist-val');
  const calcPaxInput = document.getElementById('calc-passengers');
  const calcPaxVal = document.getElementById('calc-pax-val');
  const toggleSouthMumbai = document.getElementById('toggle-south-mumbai');
  const toggleNight = document.getElementById('toggle-night');

  // Scam Shield Auditor Elements
  const shieldModeAuto = document.getElementById('shield-mode-auto');
  const shieldModeTaxi = document.getElementById('shield-mode-taxi');
  const shieldInputKm = document.getElementById('shield-input-km');
  const shieldInputCharged = document.getElementById('shield-input-charged');
  const shieldToggleNight = document.getElementById('shield-toggle-night');

  // Chart References
  let modalChartInstance = null;
  let categoryChartInstance = null;
  let fareComparisonChartInstance = null;
  let crowdChartInstance = null;
  let safetyRadarChartInstance = null;
  let footfallSecurityChartInstance = null;
  let lineCoverageChartInstance = null;
  let calcLiveChartInstance = null;

  // Show Glassmorphic Toast Notification
  function showToast(message, icon = 'ℹ️') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'glass-toast';
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  // Copy text to clipboard helper
  function copyToClipboard(text, successMsg = 'Copied to clipboard!') {
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg, '📋');
    }).catch(() => {
      showToast(text, '📞');
    });
  }

  // ========================================================
  // 1. LIVE IST MUMBAI CLOCK & RUSH HOUR DETECTOR
  // ========================================================
  function initLiveClock() {
    const clockEl = document.getElementById('ist-clock-val');
    const statusEl = document.getElementById('ist-rush-status');

    function tick() {
      const now = new Date();
      // UTC to IST (+5:30)
      const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
      const ist = new Date(utc + (3600000 * 5.5));
      const hours = ist.getHours();
      const mins = ist.getMinutes();
      const secs = ist.getSeconds();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const displayH = hours % 12 || 12;
      const timeStr = `${String(displayH).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} ${ampm} IST`;
      
      if (clockEl) clockEl.textContent = timeStr;

      if (statusEl) {
        if ((hours >= 8 && hours < 11) || (hours >= 17 && hours < 21)) {
          statusEl.textContent = 'PEAK CRUSH LOAD (HIGH RUSH)';
          statusEl.style.color = '#ff4b72';
        } else if (hours >= 11 && hours < 17) {
          statusEl.textContent = 'CALM HOURS (FAMILY IDEAL)';
          statusEl.style.color = '#34d399';
        } else {
          statusEl.textContent = 'RELAXED NIGHT SERVICE';
          statusEl.style.color = '#38bdf8';
        }
      }

      const sunsetEl = document.getElementById('horizon-sunset-status');
      const tideEl = document.getElementById('horizon-tide-status');
      if (sunsetEl) {
        sunsetEl.textContent = (hours >= 17 && hours <= 19)
          ? 'LIVE NOW! Prime Sunset Breeze till 6:45 PM'
          : 'Golden Hour Daily: 5:45 PM – 6:20 PM';
      }
      if (tideEl) {
        tideEl.textContent = (hours >= 13 && hours <= 16)
          ? 'High Tide Caution • Check Haji Ali Gate'
          : 'Moderate/Low • Haji Ali Causeway Open';
      }
    }
    tick();
    setInterval(tick, 1000);
  }

  // ========================================================
  // 2. CURATED THEMATIC TRAILS (INTERESTING ORDER)
  // ========================================================
  function initCuratedTrails() {
    const tabsBar = document.getElementById('trails-tabs-bar');
    const panel = document.getElementById('trail-active-panel');
    if (!tabsBar || !panel || !data.curatedTrails) return;

    tabsBar.innerHTML = '';
    data.curatedTrails.forEach((trail, idx) => {
      const btn = document.createElement('button');
      btn.className = `trail-tab-btn ${idx === state.activeTrailIndex ? 'active' : ''}`;
      btn.innerHTML = trail.title;
      btn.addEventListener('click', () => {
        state.activeTrailIndex = idx;
        document.querySelectorAll('.trail-tab-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
        renderActiveTrail();
      });
      tabsBar.appendChild(btn);
    });

    renderActiveTrail();
  }

  function renderActiveTrail() {
    const panel = document.getElementById('trail-active-panel');
    if (!panel || !data.curatedTrails) return;
    const trail = data.curatedTrails[state.activeTrailIndex];
    if (!trail) return;

    const timelineHtml = trail.stops.map((stop, i) => {
      const station = data.stations.find(s => s.id === stop.stationId);
      const place = station ? station.places.find(p => p.id === stop.placeId) : null;
      const placeName = place ? place.name : stop.placeId;

      return `
        <div class="trail-step-item">
          <span class="trail-step-dot"></span>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 8px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-weight: 800; color: #38bdf8; font-size: 0.85rem;">Stop ${i + 1} • ${stop.time}</span>
              <span class="station-jump-chip" style="padding: 2px 8px; font-size: 0.72rem; cursor: pointer;" onclick="window.jumpToStation('${stop.stationId}')">
                🚉 ${station ? station.name : stop.stationId}
              </span>
            </div>
            ${place && place.mustEat ? `<span style="font-size: 0.74rem; background: rgba(245, 158, 11, 0.15); color: #fde68a; border: 1px solid rgba(245, 158, 11, 0.3); padding: 2px 8px; border-radius: 4px;">🍲 Must Eat: ${place.mustEat.item.split('+')[0]}</span>` : ''}
          </div>
          <div style="font-weight: 800; font-size: 1.05rem; color: #fff; margin-bottom: 4px;">
            ${placeName}
          </div>
          <div style="font-size: 0.84rem; color: #cbd5e1; line-height: 1.5;">
            ${stop.action}
          </div>
          ${place ? `
            <div style="margin-top: 8px; display: flex; gap: 8px; align-items: center;">
              <button class="btn-view-places" style="padding: 4px 10px; font-size: 0.72rem;" onclick="window.openSpotDirect('${station.id}', '${place.id}')">
                <span>View Full Transit & Fares</span> →
              </button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    panel.innerHTML = `
      <div style="background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 14px; padding: 20px; margin-bottom: 18px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 14px;">
          <div>
            <h3 style="font-size: 1.25rem; font-weight: 900; color: #fff;">${trail.title}</h3>
            <div style="font-size: 0.85rem; color: #a5b4fc; margin-top: 2px;">${trail.tagline}</div>
          </div>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <span style="background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.3); color: #7dd3fc; padding: 4px 10px; border-radius: 6px; font-size: 0.78rem; font-weight: 700;">
              ⏱️ ${trail.duration}
            </span>
            <span style="background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); color: #34d399; padding: 4px 10px; border-radius: 6px; font-size: 0.78rem; font-weight: 700;">
              🎫 ${trail.recommendedPass}
            </span>
          </div>
        </div>
        <div style="font-size: 0.82rem; color: #94a3b8; margin-bottom: 18px; line-height: 1.5; background: rgba(0,0,0,0.3); padding: 10px 14px; border-radius: 8px;">
          <strong>🗺️ Complete Itinerary Highlights:</strong> ${trail.highlights}
        </div>
        <div class="trail-timeline">
          ${timelineHtml}
        </div>
      </div>
    `;
  }

  // ========================================================
  // 3. SMART COACH ALIGNER & BRIDGE COMPASS ENGINE
  // ========================================================
  function initCoachAligner() {
    const stationSelect = document.getElementById('coach-select-station');
    const goalSelect = document.getElementById('coach-select-goal');
    if (!stationSelect || !goalSelect || !data.coachAlignment) return;

    stationSelect.addEventListener('change', (e) => {
      state.selectedCoachStation = e.target.value;
      updateCoachGoals();
    });

    goalSelect.addEventListener('change', (e) => {
      state.selectedCoachGoalId = e.target.value;
      renderCoachVisuals();
    });

    updateCoachGoals();
  }

  function updateCoachGoals() {
    const goalSelect = document.getElementById('coach-select-goal');
    const stationData = data.coachAlignment.find(s => s.stationId === state.selectedCoachStation);
    if (!goalSelect || !stationData) return;

    goalSelect.innerHTML = '';
    stationData.options.forEach((opt, idx) => {
      const optEl = document.createElement('option');
      optEl.value = opt.id;
      optEl.textContent = opt.targetGoal;
      goalSelect.appendChild(optEl);
      if (idx === 0) state.selectedCoachGoalId = opt.id;
    });

    renderCoachVisuals();
  }

  function renderCoachVisuals() {
    const stationData = data.coachAlignment.find(s => s.stationId === state.selectedCoachStation);
    if (!stationData) return;
    const option = stationData.options.find(o => o.id === state.selectedCoachGoalId) || stationData.options[0];
    if (!option) return;

    // Door and Hack displays
    const doorEl = document.getElementById('coach-door-side-display');
    const hackEl = document.getElementById('coach-insider-hack');
    const poleEl = document.getElementById('coach-pole-indicator');

    if (doorEl) doorEl.textContent = stationData.doorSide;
    if (hackEl) hackEl.innerHTML = `<strong>Local Commuter Pro-Tip:</strong> ${option.insiderHack}`;
    if (poleEl) poleEl.textContent = `📍 ${option.platformPole}`;

    // Standard 12-Car Mumbai Local Train Composition
    const coachConfig = [
      { num: 1, type: "GEN II", class: "general" },
      { num: 2, type: "GEN I", class: "first-class" },
      { num: 3, type: "LADIES I", class: "ladies" },
      { num: 4, type: "GEN II", class: "general" },
      { num: 5, type: "LADIES II", class: "ladies" },
      { num: 6, type: "GEN II", class: "general" },
      { num: 7, type: "GEN II", class: "general" },
      { num: 8, type: "GEN I", class: "first-class" },
      { num: 9, type: "LADIES II", class: "ladies" },
      { num: 10, type: "GEN II", class: "general" },
      { num: 11, type: "GEN II", class: "general" },
      { num: 12, type: "GEN II", class: "general" }
    ];

    const container = document.getElementById('train-coaches-container');
    if (!container) return;

    container.innerHTML = `
      <div class="train-engine-cab">
        ▲ MOTOR CAB (FRONT)
      </div>
    `;

    coachConfig.forEach(c => {
      const isHighlighted = option.bestCoaches.includes(c.num);
      const coachEl = document.createElement('div');
      coachEl.className = `coach-box ${c.class} ${isHighlighted ? 'highlight' : ''}`;
      coachEl.title = `Coach ${c.num} (${c.type}) - ${isHighlighted ? 'Optimal Exit Coach!' : 'Regular Coach'}`;
      
      coachEl.innerHTML = `
        ${isHighlighted ? '<span class="coach-target-marker">⭐ BEST</span>' : ''}
        <span class="coach-box-num">C${c.num}</span>
        <span class="coach-box-type">${c.type}</span>
      `;
      container.appendChild(coachEl);
    });
  }

  // ========================================================
  // 4. 1-CLICK RTO ANTI-REFUSAL & OVERCHARGING COMPLAINT SHIELD
  // ========================================================
  function initRtoGrievanceGenerator() {
    const vehInput = document.getElementById('rto-input-veh-no');
    const violSelect = document.getElementById('rto-select-violation');
    const locInput = document.getElementById('rto-input-location');
    const destInput = document.getElementById('rto-input-destination');
    const complaintBox = document.getElementById('rto-formatted-complaint');
    const whatsappBtn = document.getElementById('rto-send-whatsapp-btn');
    const copyBtn = document.getElementById('rto-copy-complaint-btn');

    function updateComplaint() {
      if (!complaintBox) return;
      const vehNo = (vehInput ? vehInput.value.trim().toUpperCase() : 'MH-02-BT-4821') || 'MH-02-BT-4821';
      const violKey = violSelect ? violSelect.value : 'refusal';
      const loc = (locInput ? locInput.value.trim() : 'Bandra West Station') || 'Bandra West Station';
      const dest = (destInput ? destInput.value.trim() : 'Bandra Bandstand') || 'Bandra Bandstand';

      const clause = (data.rtoLegalClauses && data.rtoLegalClauses[violKey]) || {
        section: "Motor Vehicles Act Section 178(3)(b) & MMRTA Rule 22",
        penalty: "₹2,000 fine + 15-day permit suspension",
        title: "Refusal to Ply"
      };

      const now = new Date();
      const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

      const text = `🚨 FORMAL GRIEVANCE: AUTO/TAXI VIOLATION\n` +
        `To: Mumbai Traffic Police (+91 84549 99999) & RTO Mumbai\n` +
        `-----------------------------------------\n` +
        `📅 Date & Time: ${dateStr} at ${timeStr}\n` +
        `🛺 Vehicle Reg No: ${vehNo}\n` +
        `📍 Violation Location: ${loc}\n` +
        `🎯 Refused Destination: ${dest}\n` +
        `⚖️ Offense: ${clause.title}\n` +
        `📜 Legal Provision: ${clause.section}\n` +
        `⚠️ Prescribed Penalty: ${clause.penalty}\n` +
        `-----------------------------------------\n` +
        `Statement: The driver refused to operate by official meter / refused passenger transit. Requesting immediate RTO e-challan and enforcement inspection.`;

      complaintBox.textContent = text;
      return text;
    }

    if (vehInput) vehInput.addEventListener('input', updateComplaint);
    if (violSelect) violSelect.addEventListener('change', updateComplaint);
    if (locInput) locInput.addEventListener('input', updateComplaint);
    if (destInput) destInput.addEventListener('input', updateComplaint);

    updateComplaint();

    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => {
        const text = updateComplaint();
        const url = `https://api.whatsapp.com/send?phone=918454999999&text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
        showToast('Opening Mumbai Traffic Police WhatsApp (+91 84549 99999)...', '💬');
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const text = updateComplaint();
        copyToClipboard(text, 'Official Legal Notice copied to clipboard!');
      });
    }
  }

  // ========================================================
  // 5. GLOBAL JUMP HELPERS
  // ========================================================
  window.jumpToStation = function(stationId) {
    state.selectedLine = 'all';
    state.searchQuery = '';
    if (searchInput) searchInput.value = '';
    lineBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-line') === 'all'));
    renderStations();

    setTimeout(() => {
      const targetCard = document.getElementById(`station-card-${stationId}`);
      if (targetCard) {
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetCard.style.boxShadow = '0 0 35px rgba(99, 102, 241, 0.9)';
        setTimeout(() => {
          targetCard.style.boxShadow = '';
        }, 1800);
        showToast(`Jumped to ${stationId.toUpperCase()} Station!`, '🚉');
      }
    }, 120);
  };

  window.openSpotDirect = function(stationId, placeId) {
    openPlaceModal(stationId, placeId);
  };

  // Iconic Mumbai Station Devanagari Signboard Names & Highlights
  const STATION_HERITAGE_META = {
    'churchgate': { marathi: 'चर्चगेट', fact: 'South terminus of Western Railway • Queen\'s Necklace & Art Deco belt' },
    'charni-road': { marathi: 'चर्नी रोड', fact: 'Direct footbridge onto Girgaon Chowpatty sands • 120-yr-old Kyani & Co.' },
    'grant-road': { marathi: 'ग्रँट रोड', fact: '150-yr Chor Bazaar antiques • Lamington Electronics Hub • Sardar Pav Bhaji' },
    'mahalaxmi': { marathi: 'महालक्ष्मी', fact: 'Guinness Record Dhobi Ghat right on station bridge • Sea-surrounded Haji Ali' },
    'lower-parel': { marathi: 'लोअर परळ', fact: 'Restored 19th-century textile mills turned luxury Palladium & craft breweries' },
    'dadar': { marathi: 'दादर', fact: '4kg Gold Siddhivinayak roof • Cradle of Cricket • Legendary Ashok Vada Pav' },
    'bandra': { marathi: 'वांद्रे (बांद्रा)', fact: 'Queen of Suburbs • Shah Rukh Khan\'s Mannat • 1640 Portuguese Sea Fort' },
    'vile-parle': { marathi: 'विले पार्ले', fact: 'Juhu Beach sunset Pav Bhaji • Kapoor family\'s historic Prithvi Theatre Cafe' },
    'andheri': { marathi: 'अंधेरी', fact: 'Busiest Metro Line 1 hub • Versova volcanic rock beach & TV actor alleys' },
    'goregaon': { marathi: 'गोरेगाव', fact: '520-acre Bollywood Film City • Aarey Tropical Forest & Chhota Kashmir Lake' },
    'malad': { marathi: 'मालाड', fact: '₹10 Creek Ferry to Madh Island Fort • Mindspace Backroad Sizzling Brownies' },
    'borivali': { marathi: 'बोरिवली', fact: '104 sq km Sanjay Gandhi National Park • 2,000-yr-old Kanheri Buddhist Caves' },
    'csmt': { marathi: 'छत्रपती शिवाजी महाराज टर्मिनस', fact: 'UNESCO World Heritage 1887 Gothic Cathedral • Gateway of India & Cannon Pav Bhaji' },
    'byculla': { marathi: 'भायखळा', fact: 'UNESCO Award Station • Freezing Humboldt Penguins Zoo & 1872 Museum' },
    'matunga': { marathi: 'माटुंगा', fact: 'India\'s 1st All-Women Staffed Station • 1940 Cafe Madras Filter Kaapi' },
    'kurla': { marathi: 'कुर्ला', fact: '4.1M sq ft Phoenix Marketcity • -10°C Indoor Snow World & Concert Piazza' },
    'ghatkopar': { marathi: 'घाटकोपर', fact: 'Street Food Mecca: 100+ Jini & Cheese-Burst Dosas • Metro Line 1 Terminus' },
    'thane': { marathi: 'ठाणे', fact: 'Site of India\'s 1st Passenger Train (1853) • Upvan Lake & Fiery Mamledar Misal' },
    'vashi': { marathi: 'वाशी', fact: 'Navi Mumbai Creek Gateway • Winter sanctuary for thousands of Pink Flamingos' },
    'seawoods': { marathi: 'सीवूड्स ग्रँड सेंट्रल', fact: 'India\'s 1st Transit-Oriented Megamall directly atop railway platforms' },
    'sion': { marathi: 'शीव (सायन)', fact: '1669 British Hilltop Watchtower Fort • World-Famous Guru Kripa Ragda Samosa' },
    'santacruz': { marathi: 'सांताक्रूझ', fact: '₹30 Auto Shortcut to Mumbai Airport T1 • 1986 Sandwizzaa Heritage Toasties' },
    'chembur': { marathi: 'चेंबूर', fact: '1952 Vig Refreshments Dal Pakwan • Elevated Mumbai Monorail Corridor' },
    'khar-road': { marathi: 'खार रोड', fact: 'Beat Bandra crowds! Specialty Third-Wave Cafes • Chuim Cottages & Joggers Park' }
  };

  function getLiveStationTelemetry(station) {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const ist = new Date(utc + (3600000 * 5.5));
    const h = ist.getHours();
    const isPeak = (h >= 8 && h < 11) || (h >= 17 && h < 21);
    const headway = station.fastTrainStop ? (isPeak ? '2 min Fast' : '4 min Fast') : (isPeak ? '4 min Slow' : '7 min Slow');
    const vibeText = isPeak ? '🔴 Live Peak Rush' : (h >= 11 && h < 17 ? '🟢 Calm Family Hours' : '🔵 Evening Breeze');
    return { headway, vibeText, isPeak };
  }

  let activeSpotlightFilter = 'featured';

  function renderSpotlightBoards(filterMode = activeSpotlightFilter) {
    const grid = document.getElementById('spotlight-cards-grid');
    if (!grid) return;

    const featuredIds = ['dadar', 'csmt', 'churchgate', 'bandra', 'matunga', 'sion', 'santacruz', 'goregaon', 'malad', 'chembur', 'khar-road', 'thane'];
    let stationsList = [];

    if (filterMode === 'featured') {
      stationsList = featuredIds.map(id => data.stations.find(s => s.id === id)).filter(Boolean);
    } else if (filterMode === 'all') {
      stationsList = [...data.stations];
    } else if (filterMode === 'fast') {
      stationsList = data.stations.filter(s => s.fastTrainStop);
    } else if (filterMode === 'food') {
      stationsList = data.stations.filter(s => s.places.some(p => p.category === 'Food' || p.mustEat));
    } else {
      stationsList = data.stations.filter(s => s.line === filterMode);
    }

    grid.innerHTML = stationsList.map(st => {
      const meta = STATION_HERITAGE_META[st.id] || { marathi: st.name, fact: st.tagline };
      const live = getLiveStationTelemetry(st);
      const topPlace = st.places[0];
      const mustEatShort = topPlace && topPlace.mustEat ? topPlace.mustEat.item.split('+')[0].trim() : '';

      return `
        <div class="spotlight-board-card" onclick="window.jumpToStation('${st.id}')" title="Click to view full ${st.name} transit & spots">
          <div>
            <div class="rail-signboard-plaque">
              <div class="rail-signboard-marathi">${meta.marathi}</div>
              <div class="rail-signboard-english">${st.name.split('(')[0].trim()}</div>
              <div class="rail-signboard-code">${st.code} • ${st.line.toUpperCase()} LINE ${st.fastTrainStop ? '• ⚡ FAST' : '• SLOW'}</div>
            </div>

            <div class="live-eta-strip" style="margin-top: 10px;">
              <span>🚆 Next: <strong>${live.headway}</strong></span>
              <span>${live.vibeText}</span>
            </div>

            <div class="spotlight-famous-fact" style="margin-top: 10px;">
              ✨ ${meta.fact}
            </div>
          </div>

          <div class="spotlight-footer-row">
            <span>${mustEatShort ? `🍲 ${mustEatShort.slice(0, 32)}${mustEatShort.length > 32 ? '...' : ''}` : `📍 ${st.places.length} Key Spots`}</span>
            <span style="color: #fde047; font-weight: 800;">Explore →</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // ========================================================
  // DAILY MUMBAI COMMUTER EASE COMMAND CENTER
  // 1. Pass ROI vs Daily UTS Optimizer
  // 2. Fast vs Slow Train Stop Checker
  // 3. Monsoon / Disruption Bypass Detour Guide
  // ========================================================
  function initDailyCommuteTools() {
    // 1. Spotlight Filter Buttons
    document.querySelectorAll('.spotlight-filter-btn[data-spot-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.spotlight-filter-btn[data-spot-filter]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeSpotlightFilter = btn.getAttribute('data-spot-filter');
        renderSpotlightBoards(activeSpotlightFilter);
        showToast(`Spotlight showing: ${btn.textContent.trim()}`, '🚉');
      });
    });

    // 2. Pass ROI Calculator
    const tierEl = document.getElementById('pass-dist-tier');
    const classEl = document.getElementById('pass-class-select');
    const daysEl = document.getElementById('pass-days-slider');
    const daysValEl = document.getElementById('pass-days-val');
    const roiOutEl = document.getElementById('pass-roi-output');

    const PASS_TABLE = {
      short:  { second: [5, 100],  first: [50, 340],  ac: [65, 1110] },
      medium: { second: [10, 185], first: [85, 675],  ac: [110, 1620] },
      long:   { second: [15, 270], first: [115, 915], ac: [165, 1960] },
      full:   { second: [20, 315], first: [145, 1100],ac: [210, 2200] }
    };

    function updatePassRoi() {
      if (!tierEl || !classEl || !daysEl || !roiOutEl) return;
      const tier = tierEl.value;
      const cls = classEl.value;
      const days = parseInt(daysEl.value, 10) || 22;
      if (daysValEl) daysValEl.textContent = days;

      const [singleFare, passCost] = PASS_TABLE[tier][cls];
      const dailyTotalCost = singleFare * 2 * days; // Round trip per day
      const savings = dailyTotalCost - passCost;
      const breakEvenDays = Math.ceil(passCost / (singleFare * 2));

      if (savings > 0) {
        const pct = Math.round((savings / dailyTotalCost) * 100);
        roiOutEl.style.borderColor = 'rgba(16, 185, 129, 0.45)';
        roiOutEl.style.background = 'rgba(16, 185, 129, 0.1)';
        roiOutEl.innerHTML = `
          <div style="font-size: 0.72rem; font-weight: 800; color: #34d399; text-transform: uppercase;">✅ Buy Monthly Season Pass!</div>
          <div style="font-size: 1.25rem; font-weight: 900; color: #fff; margin: 4px 0;">Save ₹${savings.toLocaleString()}/mo (${pct}% Off)</div>
          <div style="font-size: 0.76rem; color: #cbd5e1;">
            Daily UTS (${days * 2} trips × ₹${singleFare}): <strong>₹${dailyTotalCost.toLocaleString()}</strong> vs Pass: <strong style="color:#34d399;">₹${passCost.toLocaleString()}</strong> • Break-even in just <strong>${breakEvenDays} commute days</strong>!
          </div>
        `;
      } else {
        roiOutEl.style.borderColor = 'rgba(245, 158, 11, 0.45)';
        roiOutEl.style.background = 'rgba(245, 158, 11, 0.1)';
        roiOutEl.innerHTML = `
          <div style="font-size: 0.72rem; font-weight: 800; color: #fde047; text-transform: uppercase;">📱 Use Daily UTS Single Tickets</div>
          <div style="font-size: 1.15rem; font-weight: 900; color: #fff; margin: 4px 0;">Daily UTS is ₹${Math.abs(savings)} Cheaper!</div>
          <div style="font-size: 0.76rem; color: #cbd5e1;">
            For ${days} days/mo, Daily UTS costs <strong>₹${dailyTotalCost.toLocaleString()}</strong> vs Pass <strong>₹${passCost.toLocaleString()}</strong>. Pass only pays off above <strong>${breakEvenDays} days/month</strong>.
          </div>
        `;
      }
    }

    if (tierEl) tierEl.addEventListener('change', updatePassRoi);
    if (classEl) classEl.addEventListener('change', updatePassRoi);
    if (daysEl) daysEl.addEventListener('input', updatePassRoi);
    updatePassRoi();

    // 3. Fast vs Slow Train Stop Checker
    const fastGrid = document.getElementById('fast-stop-checker-grid');
    if (fastGrid) {
      fastGrid.innerHTML = data.stations.map(s => `
        <button class="fast-stop-pill ${s.fastTrainStop ? 'fast-yes' : 'fast-no'}" onclick="window.jumpToStation('${s.id}')" title="${s.fastTrainStop ? 'Fast trains halt here' : 'Board Slow train (Fast trains usually skip)'}">
          ${s.fastTrainStop ? '⚡' : '🐢'} ${s.name.split('(')[0].trim()} (${s.code})
        </button>
      `).join('');
    }

    // 4. Monsoon / Line Disruption Detour Bypass
    const detourSelect = document.getElementById('detour-scenario-select');
    const detourOut = document.getElementById('detour-route-output');
    const copyDetourBtn = document.getElementById('copy-detour-btn');

    const DETOUR_PLANS = {
      'cr-sion-kurla': {
        alert: '🚨 Sion–Kurla Tracks Waterlogged (Central Mainline)',
        bypass: 'Switch at <strong>CSMT / Wadala</strong> onto <strong>Harbour Line</strong> OR take <strong>Metro Line 1 (Ghatkopar ↔ Andheri)</strong> to cross onto Western Line! Avoid road cabs near Sion Circle during High Tide.'
      },
      'wr-andheri-delay': {
        alert: '⚠️ Western Line Delay near Andheri / Bandra',
        bypass: 'Board <strong>Metro Line 1 (Andheri ↔ Ghatkopar, 21 mins)</strong> or new <strong>Aqua Line 3 / Yellow 2A Metro</strong> along Link Road. Avoid SV Road bottlenecks.'
      },
      'dadar-chokehold': {
        alert: '🔴 Dadar WR↔CR FOB Peak Rush Chokehold (6–8:30 PM)',
        bypass: 'Skip Dadar completely! Interchange at <strong>Bandra ↔ Wadala (Harbour)</strong>, <strong>Andheri ↔ Ghatkopar (Metro 1)</strong>, or use <strong>Lower Parel / Currey Road</strong> pedestrian bridge instead of Dadar Middle FOB.'
      },
      'airport-traffic': {
        alert: '✈️ Western Express Highway Gridlocked to Airport',
        bypass: 'For <strong>Domestic Terminal T1</strong>: Take Slow Local to <strong>Santacruz (East)</strong> → ₹30 Auto (6 mins). For <strong>International T2</strong>: Take Metro Line 1 to <strong>Marol Naka / Airport Road</strong>!'
      },
      'sobo-last-train': {
        alert: '🌙 Late Night Transit Post 11:30 PM in South Mumbai',
        bypass: 'Last Fast Locals leave Churchgate & CSMT around <strong>12:30 AM–1:00 AM</strong>. Missed it? BEST Night Buses (e.g., <strong>N-1 / A-124</strong>) and metered <strong>Kaali-Peeli Taxis</strong> (+25% night tariff after 12 AM) run 24x7 outside both terminus gates.'
      }
    };

    function updateDetour() {
      if (!detourSelect || !detourOut) return;
      const plan = DETOUR_PLANS[detourSelect.value] || DETOUR_PLANS['cr-sion-kurla'];
      detourOut.innerHTML = `
        <div style="font-weight: 800; color: #a5b4fc; margin-bottom: 6px;">${plan.alert}</div>
        <div>${plan.bypass}</div>
      `;
    }

    if (detourSelect) detourSelect.addEventListener('change', updateDetour);
    updateDetour();

    if (copyDetourBtn) {
      copyDetourBtn.addEventListener('click', () => {
        if (!detourOut) return;
        copyToClipboard(detourOut.textContent.trim(), 'Bypass detour plan copied!');
      });
    }
  }

  // ========================================================
  // FIRST-TIME MUMBAI VISITOR SMART TRIP PLANNER
  // Personalized itinerary, train/bus/auto guide & survival rules
  // ========================================================
  function initTouristTripPlanner() {
    const hubSelect = document.getElementById('planner-hub-select');
    const copyBtn = document.getElementById('planner-copy-itinerary-btn');
    if (!hubSelect) return;

    const pState = {
      hub: 'sobo',      // sobo | bandra | airport | eastern
      days: '1',        // 0.5 | 1 | 2 | 3
      group: 'family',  // solo | family | couple | friends
      budget: 'balanced', // saver | balanced | comfort
      activeDayIndex: 0
    };

    const GROUP_PAX = { solo: 1, couple: 2, friends: 3, family: 4 };
    const HUB_START_TIPS = {
      sobo: {
        name: 'South Mumbai (CSMT / Colaba)',
        morningLink: 'Start directly at CSMT / Churchgate! Take Kaali-Peeli Taxi (₹33 min) or Walk — NO Auto Rickshaws operate here.',
        northTransfer: 'Board any Western/Central Fast Local from Churchgate or CSMT to Dadar/Bandra in 15–22 mins.'
      },
      bandra: {
        name: 'Bandra / Khar / Dadar Hub',
        morningLink: 'Board a Southbound Fast Local from Bandra/Dadar straight to Churchgate/CSMT in just 18 mins (₹5–₹10 II Class / ₹65 AC)!',
        northTransfer: 'Autos operate by meter (₹27 min) right outside Bandra West & Khar gates.'
      },
      airport: {
        name: 'Andheri / Santacruz (Airport Belt)',
        morningLink: 'Board a Churchgate-bound Fast Local from Andheri (28 mins) OR take Aqua Line 3 / Metro 1 avoiding all road jams!',
        northTransfer: 'Metered Autos (₹27 min) & AC BEST buses (₹12) connect Juhu, Versova & Film City swiftly.'
      },
      eastern: {
        name: 'Thane / Navi Mumbai / Ghatkopar',
        morningLink: 'Take a CSMT Fast Local from Thane (35 mins) or Ghatkopar (22 mins), OR Harbour Line directly from Vashi to CSMT!',
        northTransfer: 'Metro Line 1 links Ghatkopar to Western Suburbs (Andheri) in 21 mins flat.'
      }
    };

    function getBudgetTransitNote(modeHint, distKm) {
      const autoFare = distKm <= 1.5 ? 27 : Math.round(27 + (distKm - 1.5) * 18.22);
      const taxiFare = distKm <= 1.5 ? 33 : Math.round(33 + (distKm - 1.5) * 21.90);
      if (pState.budget === 'saver') {
        return `🚆 Local II Class (₹5–₹15) + 🚌 BEST Non-AC Bus (₹10) or Walk`;
      }
      if (pState.budget === 'comfort') {
        return `❄️ AC Local / Metro (₹10–₹65) + 📱 App Cab / AC Taxi (~₹${Math.round(115 + distKm * 19)})`;
      }
      return modeHint === 'sobo'
        ? `🚕 Kaali-Peeli Meter Taxi (~₹${taxiFare}) or Electric BEST Bus (₹12)`
        : `🛺 Meter Auto (~₹${autoFare}) or Local Train (₹10–₹50)`;
    }

    function buildDayPlans() {
      const hubInfo = HUB_START_TIPS[pState.hub] || HUB_START_TIPS.sobo;
      const g = pState.group;
      const d = pState.days;

      const day1Half = [
        {
          time: '09:00 AM', stationId: 'csmt', placeId: 'csmt-heritage', zone: 'sobo', dist: 0.1,
          trainHint: hubInfo.morningLink,
          tip: 'Click iconic photos outside the 1887 UNESCO Gothic facade & eat Cannon Amul Butter Pav Bhaji across DN Road.'
        },
        {
          time: '10:30 AM', stationId: 'csmt', placeId: 'gateway-of-india', zone: 'sobo', dist: 2.6,
          trainHint: 'From CSMT, take Kaali-Peeli Taxi (₹57 meter) or Double-Decker Bus 112 (₹12) straight to Apollo Bunder.',
          tip: 'Admire the Taj Mahal Palace & Gateway Arch; stroll nearby Colaba Causeway stalls.'
        },
        {
          time: '12:30 PM', stationId: 'churchgate', placeId: 'marine-drive', zone: 'sobo', dist: 0.8,
          trainHint: 'Short 10-min taxi ride across Oval Maidan to Marine Drive Promenade.',
          tip: g === 'family' ? 'Enjoy shaded promenade breeze + lunch at classic Kyani & Co. (Marine Lines).' : 'Stroll Queen\'s Necklace + grab refreshing watermelon & chai along the seafront.'
        }
      ];

      const day1Full = [
        {
          time: '08:30 AM', stationId: 'csmt', placeId: 'csmt-heritage', zone: 'sobo', dist: 0.1,
          trainHint: hubInfo.morningLink,
          tip: 'Begin early before heat & crowds! Marvel at UNESCO Gothic arches & grab classic Irani chai nearby.'
        },
        {
          time: '10:00 AM', stationId: 'csmt', placeId: 'gateway-of-india', zone: 'sobo', dist: 2.6,
          trainHint: 'Kaali-Peeli Meter Taxi (~₹57) or Bus 112 Electric Double-Decker (₹12) from CSMT.',
          tip: 'Gateway of India Waterfront + Taj Mahal Palace photo + Colaba Causeway souvenir stroll.'
        },
        {
          time: '01:00 PM', stationId: 'charni-road', placeId: g === 'friends' ? 'kyani-irani-cafe' : 'asiatic-library', zone: 'sobo', dist: 1.0,
          trainHint: g === 'friends' ? 'Cab to Metro Cinema / Marine Lines for 1904 Kyani & Co.' : 'Walk past Flora Fountain to Asiatic Society 30 Grand Steps & Horniman Circle.',
          tip: g === 'friends' ? 'Must Eat: Brun Maska, Irani Chai & Mutton Kheema (₹150).' : 'Bollywood movie steps photo + Starbucks Horniman Circle AC lunch break.'
        },
        {
          time: '04:00 PM', stationId: 'dadar', placeId: g === 'couple' ? 'shivaji-park' : 'siddhivinayak-temple', zone: 'sobo', dist: 1.5,
          trainHint: 'Board Northbound Western Fast Local from Churchgate/Charni Rd to Dadar (15 mins). Door opens Left/Right per PF.',
          tip: g === 'couple' ? 'Walk Shivaji Park promenade + share spicy Ashok Vada Pav with extra crunchy chura!' : 'Seek blessings at Siddhivinayak Temple + eat hot Modaks & Ashok Vada Pav nearby.'
        },
        {
          time: '06:30 PM', stationId: 'bandra', placeId: 'bandra-bandstand', zone: 'suburb', dist: 2.2,
          trainHint: '1-stop local train hop from Dadar to Bandra (8 mins). Take Meter Auto (₹40) from Bandra West auto queue.',
          tip: 'Golden hour sunset outside SRK\'s Mannat, Bandra Fort overlooking Sea Link & ice cream at Carter Road!'
        }
      ];

      const day2Classic = [
        {
          time: '09:00 AM', stationId: 'matunga', placeId: 'cafe-madras-matunga', zone: 'sobo', dist: 0.4,
          trainHint: 'Central Slow Local to Matunga (East Exit) — India\'s 1st All-Women Managed Station.',
          tip: 'Authentic Mumbai breakfast at 1940 Cafe Madras: Podi Idli, Set Dosa & frothy Brass Filter Kaapi!'
        },
        {
          time: '11:30 AM', stationId: 'mahalaxmi', placeId: g === 'family' ? 'haji-ali-dargah' : 'dhobi-ghat', zone: 'sobo', dist: 0.2,
          trainHint: 'Western Slow Local to Mahalaxmi — Dhobi Ghat viewpoint is right on the station bridge!',
          tip: 'Witness 1,000+ historic stone washing pens from the bridge, then visit Haji Ali sea causeway (check tide).'
        },
        {
          time: '03:00 PM', stationId: 'bandra', placeId: g === 'family' ? 'mount-mary-basilica' : 'linking-road', zone: 'suburb', dist: 1.4,
          trainHint: 'Fast Local to Bandra West; always demand electronic meter Auto (₹27 min).',
          tip: g === 'family' ? 'Peaceful hilltop Neo-Gothic Mount Mary Basilica overlooking the sea.' : 'Bargain fashion hunt on Linking Road + Mineral Water Pani Puri at Elco Arcade!'
        },
        {
          time: '06:00 PM', stationId: 'vile-parle', placeId: g === 'couple' ? 'prithvi-theatre' : 'juhu-beach', zone: 'suburb', dist: 2.6,
          trainHint: 'Local train 2 stops north to Vile Parle West → Meter Auto (~₹47).',
          tip: g === 'couple' ? 'Irish Coffee under glowing fairy lights at Prithvi Cafe followed by Juhu Beach walk.' : 'Watch Arabian Sea sunset at Juhu Chowpatty with buttery Pav Bhaji & Kala Khatta Gola!'
        }
      ];

      const day3Complete = [
        {
          time: '08:30 AM', stationId: 'borivali', placeId: g === 'friends' ? 'kanheri-caves' : 'sgnp-park', zone: 'suburb', dist: 1.2,
          trainHint: 'Western Fast Local to Borivali (East Exit) → ₹27 minimum Meter Auto to Sanjay Gandhi National Park gate.',
          tip: 'Cycle lush emerald forest trails & ride the shuttle bus to 2,000-year-old rock-cut Kanheri Buddhist Caves!'
        },
        {
          time: '01:30 PM', stationId: 'byculla', placeId: g === 'family' ? 'byculla-zoo' : 'dr-bhau-daji-lad', zone: 'sobo', dist: 0.3,
          trainHint: 'Central Slow Local to Byculla East (3-minute walk straight into Rani Bagh).',
          tip: g === 'family' ? 'Humboldt Penguins in -2°C underwater tunnel (₹100 Family Pass) + 160-yr Botanical Gardens!' : 'Mumbai\'s oldest 1872 Victorian museum (₹10 entry) with mint-green & gold-leaf halls.'
        },
        {
          time: '05:30 PM', stationId: 'ghatkopar', placeId: g === 'couple' ? 'upvan-lake' : 'ghatkopar-khau-galli', zone: 'suburb', dist: 0.6,
          trainHint: g === 'couple' ? 'Central Fast Local to Thane West → Meter Auto to Upvan Lake Promenade.' : 'Central Fast Local / Metro 1 to Ghatkopar East (7-min walk to Vallabh Bagh Lane).',
          tip: g === 'couple' ? 'Serene Yeoor Hills sunset over Upvan Lake + mild Mamledar Misal Pav!' : 'Grand street food finale: Signature Cheese-Burst Jini Dosa & Remi Ice Bhel!'
        }
      ];

      if (d === '0.5') return [{ label: 'Half-Day Express Sprint (5 Hrs)', stops: day1Half }];
      if (d === '1') return [{ label: 'Day 1: The Complete Mumbai Essential Loop', stops: day1Full }];
      if (d === '2') return [
        { label: 'Day 1: South Mumbai Heritage & Coastal Sunset', stops: day1Full },
        { label: 'Day 2: Food Legends, Bandra & Juhu Shores', stops: day2Classic }
      ];
      return [
        { label: 'Day 1: South Mumbai Heritage & Coastal Sunset', stops: day1Full },
        { label: 'Day 2: Food Legends, Bandra & Juhu Shores', stops: day2Classic },
        { label: 'Day 3: 2,000-Yr Caves, Penguins & Food Street', stops: day3Complete }
      ];
    }

    function computePlanBudget(daysPlan) {
      const pax = GROUP_PAX[pState.group] || 2;
      const numDays = pState.days === '0.5' ? 0.5 : parseInt(pState.days, 10);
      let transitPerPerson = 0;
      let foodEntryPerPerson = Math.round(numDays * (pState.budget === 'saver' ? 280 : pState.budget === 'balanced' ? 520 : 1100));

      if (pState.budget === 'saver') {
        transitPerPerson = Math.round(numDays * 85); // II Class + BEST ₹10 buses
      } else if (pState.budget === 'balanced') {
        transitPerPerson = Math.round(numDays * (pax >= 3 ? 175 : 240)); // Meter auto/taxi split + Local train
      } else {
        transitPerPerson = Math.round(numDays * (pax >= 3 ? 420 : 620)); // AC Local + Aqua Line + Uber/Cab
      }

      const totalPerPerson = transitPerPerson + foodEntryPerPerson;
      const totalGroup = totalPerPerson * pax;
      const passName = pState.budget === 'saver'
        ? '🎫 UTS II Class + BEST ₹75 Day Pass'
        : (pState.budget === 'balanced' ? '⚖️ UTS I/II Class + Shared Meter Auto/Taxi' : '❄️ AC Local + Metro ₹210 1-Day Pass');

      return { pax, transitPerPerson, foodEntryPerPerson, totalPerPerson, totalGroup, passName };
    }

    function renderPlan() {
      const daysPlan = buildDayPlans();
      if (pState.activeDayIndex >= daysPlan.length) pState.activeDayIndex = 0;
      const budget = computePlanBudget(daysPlan);

      const groupLabelMap = { solo: 'Solo Explorer (1 Pax)', family: 'Family Group (4 Pax)', couple: 'Couple Getaway (2 Pax)', friends: 'Friends Squad (3 Pax)' };
      const titleMap = {
        '0.5': '5-Hour Quick Highlights: Heritage, Seaface & Street Food',
        '1': '1-Day Ultimate South Mumbai + Bandra Sunset Loop',
        '2': '2-Day Classic: Colonial South Mumbai + Food & Coast',
        '3': '3-Day Complete Mumbai: Heritage, Caves, Penguins & Khau Galli'
      };

      document.getElementById('planner-plan-subtitle').textContent = `${daysPlan.length === 1 && pState.days === '0.5' ? '5-HOUR' : pState.days + '-DAY'} ${groupLabelMap[pState.group].toUpperCase()} BLUEPRINT`;
      document.getElementById('planner-plan-title').textContent = titleMap[pState.days];
      document.getElementById('planner-best-pass').textContent = budget.passName;

      // Budget Summary Cards
      document.getElementById('planner-cost-strip').innerHTML = `
        <div class="planner-cost-cell">
          <div class="planner-cost-lbl">Transit / Person</div>
          <div class="planner-cost-val" style="color: #38bdf8;">₹${budget.transitPerPerson}</div>
        </div>
        <div class="planner-cost-cell">
          <div class="planner-cost-lbl">Food & Entry / Pax</div>
          <div class="planner-cost-val" style="color: #fbbf24;">₹${budget.foodEntryPerPerson}</div>
        </div>
        <div class="planner-cost-cell">
          <div class="planner-cost-lbl">Total / Person</div>
          <div class="planner-cost-val" style="color: #34d399;">₹${budget.totalPerPerson}</div>
        </div>
        <div class="planner-cost-cell" style="border-color: rgba(99,102,241,0.45); background: rgba(99,102,241,0.12);">
          <div class="planner-cost-lbl">Group Total (${budget.pax}x)</div>
          <div class="planner-cost-val" style="color: #fff;">₹${budget.totalGroup.toLocaleString()}</div>
        </div>
      `;

      // Day Tabs
      const dayTabsEl = document.getElementById('planner-day-tabs');
      dayTabsEl.innerHTML = daysPlan.map((dp, idx) => `
        <button class="planner-day-btn ${idx === pState.activeDayIndex ? 'active' : ''}" data-day-tab="${idx}">
          ${dp.label}
        </button>
      `).join('');

      dayTabsEl.querySelectorAll('.planner-day-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          pState.activeDayIndex = parseInt(btn.getAttribute('data-day-tab'), 10);
          renderPlan();
        });
      });

      // Render Active Day Stops
      const activeDay = daysPlan[pState.activeDayIndex];
      const stopsListEl = document.getElementById('planner-stops-list');
      stopsListEl.innerHTML = activeDay.stops.map((st, idx) => {
        const station = data.stations.find(s => s.id === st.stationId);
        const place = station ? station.places.find(p => p.id === st.placeId) : null;
        const stName = station ? `${station.name} (${station.code})` : st.stationId;
        const plName = place ? place.name : st.placeId;
        const lastMile = getBudgetTransitNote(st.zone, st.dist);

        return `
          <div class="planner-stop-card">
            <div class="planner-stop-top">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span style="background: rgba(56,189,248,0.18); color: #38bdf8; font-weight: 800; font-size: 0.74rem; padding: 3px 9px; border-radius: 999px;">Step ${idx + 1} • ${st.time}</span>
                <span style="font-weight: 800; color: #fff; font-size: 0.96rem;">${plName}</span>
              </div>
              <div style="display: flex; gap: 6px;">
                <button class="fast-stop-pill fast-yes" onclick="window.jumpToStation('${st.stationId}')" style="font-size: 0.68rem;">🚉 ${stName}</button>
                ${place ? `<button class="btn-view-places" onclick="window.openSpotDirect('${st.stationId}','${st.placeId}')" style="padding: 3px 10px; font-size: 0.7rem;">Details & Fares →</button>` : ''}
              </div>
            </div>
            <div style="font-size: 0.76rem; color: #fde68a;"><strong>How to Reach:</strong> ${st.trainHint}</div>
            <div style="font-size: 0.74rem; color: #94a3b8;"><strong>Last Mile (${st.budget || pState.budget.toUpperCase()}):</strong> ${lastMile}</div>
            <div style="font-size: 0.78rem; color: #cbd5e1;">✨ <strong>What to do & eat:</strong> ${st.tip}</div>
          </div>
        `;
      }).join('');

      // Tailored First-Timer Golden Rules
      const survivalEl = document.getElementById('planner-survival-card');
      const groupAdvice = pState.group === 'family'
        ? '<strong>Family Tip:</strong> Strictly travel between <strong>11:00 AM – 4:30 PM</strong> or after <strong>8:30 PM</strong> on trains so kids/seniors get seats easily; board <strong>First Class or AC Local</strong> with strollers.'
        : (pState.group === 'solo'
          ? '<strong>Solo Explorer Tip:</strong> Use <strong>BEST Buses (₹10 Non-AC / ₹12 AC)</strong> & <strong>Sharing Autos (₹15–₹20)</strong> to keep your entire daily transit under ₹100!'
          : '<strong>Group Savings Tip:</strong> For 3–4 people, taking ONE whole <strong>Meter Auto (₹27 min)</strong> or ONE <strong>Kaali-Peeli Taxi (₹33 min)</strong> is cheaper and faster than buying 3–4 separate sharing tickets!');

      survivalEl.innerHTML = `
        <div style="font-weight: 800; color: #34d399; font-size: 0.84rem; margin-bottom: 6px;">🛡️ First-Time Mumbai Survival Golden Rules (Zero Confusion!):</div>
        <div>1️⃣ <strong>Auto vs Taxi Boundary:</strong> Auto Rickshaws are <u>strictly banned</u> south of Bandra/Sion (Churchgate, CSMT, Dadar). Look for black-and-yellow <strong>Kaali-Peeli Taxis (₹33 min)</strong> or <strong>BEST Buses (₹10)</strong> there!</div>
        <div>2️⃣ <strong>Skip Ticket Lines:</strong> Download the official <strong>UTS App</strong> (or Mumbai One) for instant paperless tickets, or scan Station QR posters!</div>
        <div>3️⃣ ${groupAdvice}</div>
        <div>4️⃣ <strong>Emergency Help Always Near:</strong> Railway Police RPF <strong>139</strong> • GRP <strong>1512</strong> • Women Safety <strong>103</strong> • Driver Refusal <strong>1800-22-0110</strong>.</div>
      `;
    }

    // Wire inputs
    hubSelect.addEventListener('change', (e) => {
      pState.hub = e.target.value;
      renderPlan();
    });

    document.querySelectorAll('[data-plan-days]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-plan-days]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        pState.days = btn.getAttribute('data-plan-days');
        pState.activeDayIndex = 0;
        renderPlan();
      });
    });

    document.querySelectorAll('[data-plan-group]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-plan-group]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        pState.group = btn.getAttribute('data-plan-group');
        renderPlan();
      });
    });

    document.querySelectorAll('[data-plan-budget]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-plan-budget]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        pState.budget = btn.getAttribute('data-plan-budget');
        renderPlan();
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const plans = buildDayPlans();
        const budget = computePlanBudget(plans);
        const title = document.getElementById('planner-plan-title').textContent;
        const lines = [`🗺️ MUMBAI VISITOR TRIP PLAN: ${title}`, `💰 Est. Budget: ₹${budget.totalPerPerson}/person (Group Total: ₹${budget.totalGroup}) | ${budget.passName}`, ``];
        plans.forEach(dp => {
          lines.push(`📅 ${dp.label}`);
          dp.stops.forEach((s, i) => {
            const station = data.stations.find(x => x.id === s.stationId);
            const place = station && station.places.find(y => y.id === s.placeId);
            lines.push(`  ${i + 1}. [${s.time}] ${place ? place.name : s.placeId} (${station ? station.name : s.stationId}) — ${s.tip}`);
          });
          lines.push('');
        });
        lines.push(`🛡️ Emergency: RPF 139 | GRP 1512 | Auto/Taxi Complaint 1800-22-0110`);
        copyToClipboard(lines.join('\n'), 'Complete Mumbai Trip Itinerary copied for WhatsApp!');
      });
    }

    renderPlan();
  }

  // Initialize App
  function init() {
    initLiveClock();
    updateSummaryStats();
    renderSpotlightBoards('featured');
    initDailyCommuteTools();
    initTouristTripPlanner();
    renderStations();
    initCuratedTrails();
    initCoachAligner();
    initRtoGrievanceGenerator();
    setupEventListeners();
    try {
      if (typeof Chart !== 'undefined') {
        initDashboardCharts();
      } else {
        console.warn('Chart.js CDN not available (offline). Main UI functions normally.');
      }
    } catch (err) {
      console.warn('Chart initialization error:', err);
    }
    updateCalculator();
    updateScamShieldAuditor();
  }

  // Update Summary Counts in Header & Hero KPI
  function updateSummaryStats() {
    let placesCount = 0;
    data.stations.forEach(st => {
      placesCount += st.places.length;
    });
    if (totalStationsEl) totalStationsEl.textContent = data.stations.length;
    if (totalPlacesEl) totalPlacesEl.textContent = placesCount;
    const heroStations = document.getElementById('hero-kpi-stations');
    const heroPlaces = document.getElementById('hero-kpi-places');
    if (heroStations) heroStations.textContent = data.stations.length;
    if (heroPlaces) heroPlaces.textContent = placesCount;
  }

  // Filter Stations
  function getFilteredStations() {
    return data.stations.filter(station => {
      const matchesLine = state.selectedLine === 'all' || station.line === state.selectedLine;
      
      const query = state.searchQuery.toLowerCase().trim();
      const matchesSearch = !query || 
        station.name.toLowerCase().includes(query) ||
        station.code.toLowerCase().includes(query) ||
        station.zone.toLowerCase().includes(query) ||
        station.places.some(p => 
          p.name.toLowerCase().includes(query) || 
          p.category.toLowerCase().includes(query) ||
          p.tags.some(t => t.toLowerCase().includes(query)) ||
          (p.famousFor && p.famousFor.some(f => f.toLowerCase().includes(query)))
        );

      const matchesCategory = state.selectedCategory === 'all' ||
        station.places.some(p => p.category.toLowerCase().includes(state.selectedCategory.toLowerCase()));

      return matchesLine && matchesSearch && matchesCategory;
    });
  }

  // Render Station Cards with Door Side and Best Exits
  function renderStations() {
    const filteredStations = getFilteredStations();
    stationsGrid.innerHTML = '';

    if (filteredStations.length === 0) {
      stationsGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
          <div style="font-size: 3rem; margin-bottom: 12px;">🔍</div>
          <h3 style="font-size: 1.3rem; color: #fff; margin-bottom: 8px;">No Mumbai Stations Found</h3>
          <p>Try searching for "Churchgate", "Bandra", "Dadar", or spot names like "Marine Drive", "Juhu", "Kanheri".</p>
        </div>
      `;
      return;
    }

    filteredStations.forEach(station => {
      const card = document.createElement('div');
      card.className = `station-card glow-${station.line}`;
      card.id = `station-card-${station.id}`;

      let lineBadgeClass = 'badge-western';
      if (station.line === 'central') lineBadgeClass = 'badge-central';
      if (station.line === 'harbour') lineBadgeClass = 'badge-harbour';

      const displayPlaces = state.selectedCategory === 'all' 
        ? station.places 
        : station.places.filter(p => p.category.toLowerCase().includes(state.selectedCategory.toLowerCase()));

      const placesListHtml = (displayPlaces.length > 0 ? displayPlaces : station.places).map(p => `
        <div class="place-row-item" data-place-id="${p.id}" data-station-id="${station.id}">
          <div class="place-row-left">
            <span class="place-row-name">${p.name}</span>
            <div class="place-row-meta">
              <span>⭐ ${p.rating}</span>
              <span>•</span>
              <span>📍 ${p.distanceKm} km</span>
              <span>•</span>
              <span>⏱️ ~${p.estWalkingTimeMins}m</span>
              ${p.mustEat ? `<span>•</span> <span style="color: #fde68a;">🍲 ${p.mustEat.item.split('+')[0]}</span>` : ''}
            </div>
          </div>
          <span class="place-row-badge">${p.category}</span>
        </div>
      `).join('');

      card.innerHTML = `
        <div class="station-header-media">
          <img src="${station.image}?v=pratyush2026" alt="${station.name}" class="station-img" onerror="this.src='images/marine-drive.jpg'" />
          <div class="station-media-overlay"></div>
          
          <div class="station-badge-group">
            <span class="line-badge ${lineBadgeClass}">${station.lineName}</span>
            ${station.fastTrainStop ? '<span class="fast-tag">⚡ FAST TRAIN STOP</span>' : '<span class="fast-tag" style="background: rgba(99, 102, 241, 0.85);">SLOW LINE STOP</span>'}
          </div>

          <div class="station-title-overlay">
            <div class="station-name">
              <span>${station.name}</span>
              <span class="station-code">${station.code}</span>
            </div>
            <div class="station-zone">Zone: ${station.zone} • ${station.platforms} Platforms</div>
          </div>
        </div>

        <div class="station-body">
          <!-- Stylish Mumbai Station Heritage Nameplate & Live Telemetry -->
          <div class="card-heritage-strip">
            <span class="card-marathi-title">🚉 ${(STATION_HERITAGE_META[station.id] && STATION_HERITAGE_META[station.id].marathi) || station.name} • ${station.code}</span>
            <span class="card-live-vibe-pill">🚆 ${getLiveStationTelemetry(station).headway}</span>
          </div>

          <div class="station-tagline">${station.tagline}</div>

          <div class="card-trivia-box">
            ✨ <strong>Why Famous:</strong> ${(STATION_HERITAGE_META[station.id] && STATION_HERITAGE_META[station.id].fact) || station.tagline}
          </div>
          
          <!-- Killer Feature: Platform Door Opening Direction & Recommended Exit -->
          <div class="platform-direction-bar">
            <span>🚪 <strong>Door Opens:</strong></span>
            <span class="door-side-pill">${station.doorSideArrival}</span>
          </div>

          <div style="font-size: 0.74rem; color: #cbd5e1; background: rgba(255,255,255,0.03); padding: 6px 10px; border-radius: 6px; margin-bottom: 12px;">
            🚶 <strong>Best Exit Gate:</strong> ${station.bestExit}
          </div>

          <div class="station-security-badge-row">
            <span>🛡️ Station Security Score:</span>
            <span class="security-score-val">⭐ ${station.safety.score} / 10 (Verified Safe)</span>
          </div>

          <!-- Visual Footfall & Safety Progress Bars -->
          <div class="station-metrics-strip">
            <div class="station-metric-cell">
              <div class="metric-cell-top">
                <span>👥 Daily Footfall</span>
                <span style="color: #38bdf8;">${station.dailyFootfall.split(' ')[0]}</span>
              </div>
              <div class="metric-progress-track">
                <div class="metric-progress-fill" style="width: ${Math.min(100, Math.round((parseInt(station.dailyFootfall.replace(/,/g, ''), 10) || 300000) / 7200))}%; background: linear-gradient(90deg, #38bdf8, #6366f1);"></div>
              </div>
            </div>
            <div class="station-metric-cell">
              <div class="metric-cell-top">
                <span>🔒 Surveillance Index</span>
                <span style="color: #34d399;">${Math.round(station.safety.score * 10)}%</span>
              </div>
              <div class="metric-progress-track">
                <div class="metric-progress-fill" style="width: ${Math.round(station.safety.score * 10)}%; background: linear-gradient(90deg, #10b981, #34d399);"></div>
              </div>
            </div>
          </div>

          <div class="transit-rules-pill">
            ${station.transitNote}
          </div>

          <div class="places-mini-header">Nearby Attractions (${station.places.length} Key Spots)</div>
          <div class="places-list">
            ${placesListHtml}
          </div>

          <div class="station-footer">
            <span style="font-size: 0.74rem; color: var(--text-dim);">Click spot for transit fares & security info</span>
            <button class="btn-view-places" data-first-place="${station.places[0].id}" data-station-id="${station.id}">
              <span>View Spot Details</span> →
            </button>
          </div>
        </div>
      `;

      stationsGrid.appendChild(card);
    });

    document.querySelectorAll('.place-row-item, .btn-view-places').forEach(el => {
      el.addEventListener('click', () => {
        const placeId = el.getAttribute('data-place-id') || el.getAttribute('data-first-place');
        const stationId = el.getAttribute('data-station-id');
        if (placeId && stationId) {
          openPlaceModal(stationId, placeId);
        }
      });
    });
  }

  // Open Place Details Modal with Interactive Transit Breakdown & Rich Famous Lore
  function openPlaceModal(stationId, placeId) {
    const station = data.stations.find(s => s.id === stationId);
    if (!station) return;
    const place = station.places.find(p => p.id === placeId);
    if (!place) return;

    state.activeModalPlace = { station, place };

    // Update modal header
    document.getElementById('modal-hero-img').src = `${place.image}?v=pratyush2026`;
    document.getElementById('modal-place-title').textContent = place.name;
    document.getElementById('modal-station-name').textContent = `${station.name} (${station.lineName}) • ${place.distanceKm} km from station`;

    // Tags
    const tagsContainer = document.getElementById('modal-tags-container');
    tagsContainer.innerHTML = `
      <span class="modal-tag" style="background: rgba(99, 102, 241, 0.25); color: #c7d2fe;">📂 ${place.category}</span>
      <span class="modal-tag" style="background: rgba(245, 158, 11, 0.25); color: #fde68a;">⭐ ${place.rating} (${place.reviewsCount.toLocaleString()} reviews)</span>
      <span class="modal-tag">🕒 Best Time: ${place.bestTime}</span>
      <span class="modal-tag">🎟️ Entry: ${place.entryFee}</span>
      <span class="modal-tag" style="background: rgba(16, 185, 129, 0.2); color: #34d399;">🛡️ Station Security: ${station.safety.score}/10</span>
      <span class="modal-tag" style="background: rgba(56, 189, 248, 0.2); color: #7dd3fc;">🚪 Train Door: ${station.doorSideArrival.split(';')[0]}</span>
    `;

    document.getElementById('modal-desc').textContent = place.description;
    document.getElementById('modal-why-visit').textContent = `✨ Why Visit: ${place.whyVisit}`;

    // Security alert banner inside modal
    const secBox = document.getElementById('modal-security-box');
    if (secBox) {
      let famousLoreHtml = '';
      if (place.famousFor && place.famousFor.length > 0) {
        famousLoreHtml = `
          <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 14px 16px; margin-bottom: 16px;">
            <div style="font-size: 0.8rem; font-weight: 800; color: #fde68a; text-transform: uppercase; margin-bottom: 8px;">
              🌟 Famous For & Iconic Lore:
            </div>
            <ul style="padding-left: 20px; font-size: 0.84rem; color: #cbd5e1; line-height: 1.6;">
              ${place.famousFor.map(item => `<li>${item}</li>`).join('')}
            </ul>
          </div>
        `;
      }

      let mustEatHtml = '';
      if (place.mustEat) {
        mustEatHtml = `
          <div style="background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 10px; padding: 12px 16px; margin-bottom: 16px; display: grid; grid-template-columns: 1fr auto; gap: 12px; align-items: center;">
            <div>
              <div style="font-size: 0.72rem; font-weight: 800; color: #f59e0b; text-transform: uppercase;">🍲 Iconic Food / Must-Eat Item:</div>
              <div style="font-size: 0.95rem; font-weight: 800; color: #fff; margin-top: 2px;">${place.mustEat.item}</div>
              <div style="font-size: 0.76rem; color: #94a3b8; margin-top: 2px;">📍 ${place.mustEat.spot}</div>
            </div>
            <div style="background: rgba(245, 158, 11, 0.2); color: #fde68a; font-weight: 800; padding: 6px 12px; border-radius: 6px; font-size: 0.88rem; white-space: nowrap;">
              ${place.mustEat.price}
            </div>
          </div>
        `;
      }

      let insiderSecretHtml = '';
      if (place.insiderSecret) {
        insiderSecretHtml = `
          <div style="background: rgba(99, 102, 241, 0.1); border-left: 3px solid #6366f1; border-radius: 0 8px 8px 0; padding: 10px 14px; margin-bottom: 12px; font-size: 0.82rem; color: #c7d2fe;">
            💡 <strong>Local Commuter Insider Secret:</strong> ${place.insiderSecret}
          </div>
        `;
      }

      let photoAngleHtml = '';
      if (place.bestPhotoAngle) {
        photoAngleHtml = `
          <div style="background: rgba(6, 182, 212, 0.08); border-left: 3px solid #06b6d4; border-radius: 0 8px 8px 0; padding: 10px 14px; margin-bottom: 16px; font-size: 0.82rem; color: #a5f3fc;">
            📸 <strong>Best Photo Angle & Golden Hour Shot:</strong> ${place.bestPhotoAngle}
          </div>
        `;
      }

      secBox.innerHTML = `
        ${famousLoreHtml}
        ${mustEatHtml}
        ${insiderSecretHtml}
        ${photoAngleHtml}
        <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 10px; padding: 12px 16px; margin-bottom: 20px;">
          <div style="font-size: 0.76rem; font-weight: 800; color: #34d399; text-transform: uppercase; margin-bottom: 4px;">🛡️ Commuter Safety & Station Security Infrastructure (${station.safety.score}/10):</div>
          <div style="font-size: 0.84rem; color: #e2e8f0;">${place.safetyTip}</div>
          <div style="font-size: 0.74rem; color: #94a3b8; margin-top: 8px; line-height: 1.5;">
            <div><strong>Station GRP Post:</strong> ${station.safety.grpPost}</div>
            <div><strong>CCTV & Lighting:</strong> ${station.safety.cctv} • ${station.safety.lighting}</div>
            <div><strong>Ladies Special & Night Advisory:</strong> ${station.safety.ladiesSpecial} — ${station.safety.nightAdvisory}</div>
          </div>
        </div>
      `;
    }

    renderModalTransitTabs(station, place);
    renderModalChart(place);

    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  // Populate Transit Tab Panes
  function renderModalTransitTabs(station, place) {
    const t = place.transit;

    // 1. Walking Tab
    const walkPane = document.getElementById('tab-walking');
    walkPane.innerHTML = `
      <div class="transit-card">
        <div class="transit-header-row">
          <div class="transit-type">🚶 Walking Guide</div>
          <span class="transit-cost-pill">FREE (₹0)</span>
        </div>
        <div class="transit-detail-grid">
          <div class="detail-item">
            <div class="detail-label">Distance</div>
            <div class="detail-val">${t.walking.distanceKm} km</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Walking Time</div>
            <div class="detail-val">~${t.walking.timeMins} mins</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Route Feasibility</div>
            <div class="detail-val" style="color: ${t.walking.possible ? '#34d399' : '#f87171'}">${t.walking.difficulty}</div>
          </div>
        </div>
        <div class="transit-tip-box">
          <strong>Recommended Walking Route:</strong> ${t.walking.route}
        </div>
      </div>
    `;

    // 2. Bus Tab
    const busPane = document.getElementById('tab-bus');
    busPane.innerHTML = `
      <div class="transit-card">
        <div class="transit-header-row">
          <div class="transit-type">🚌 BEST Bus Service</div>
          <span class="transit-cost-pill">₹${t.bus.fareSolo} per person</span>
        </div>
        <div class="transit-detail-grid">
          <div class="detail-item">
            <div class="detail-label">Bus Numbers</div>
            <div class="detail-val" style="color: #60a5fa;">${t.bus.busNumbers.join(', ')}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Nearest Stop</div>
            <div class="detail-val">${t.bus.stopName}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Frequency</div>
            <div class="detail-val">Every ${t.bus.frequencyMins} mins</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">AC Bus Option</div>
            <div class="detail-val">${t.bus.acAvailable ? '✅ Available (₹12 min)' : 'Non-AC only (₹10 min)'}</div>
          </div>
        </div>
        <div class="transit-tip-box">
          <strong>BEST Bus Travel Tip:</strong> ${t.bus.tip}
        </div>
      </div>
    `;

    // 3. Auto Rickshaw Tab
    const autoPane = document.getElementById('tab-auto');
    if (!station.autoAllowed || !t.auto.available) {
      autoPane.innerHTML = `
        <div class="transit-card" style="border-color: rgba(239, 68, 68, 0.4); background: rgba(239, 68, 68, 0.05);">
          <div class="transit-header-row">
            <div class="transit-type" style="color: #f87171;">🚫 Auto Rickshaws Prohibited Here</div>
            <span class="transit-cost-pill" style="background: rgba(239, 68, 68, 0.2); color: #f87171; border-color: rgba(239, 68, 68, 0.4);">NOT AVAILABLE</span>
          </div>
          <p style="font-size: 0.85rem; color: #cbd5e1; margin-bottom: 12px;">
            Under Mumbai Municipal regulations, Auto Rickshaws are strictly banned in South Mumbai (south of Bandra / Sion). 
            Please use <strong>Kaali-Peeli Taxis</strong> or <strong>BEST Buses</strong> instead.
          </p>
          <div class="transit-tip-box" style="background: rgba(245, 158, 11, 0.1); border-left-color: #f59e0b; color: #fde68a;">
            💡 <em>Rule of Thumb:</em> Bandra and northwards = Autos allowed. Dadar, Lower Parel, CSMT, Churchgate = Taxis only.
          </div>
        </div>
      `;
    } else {
      autoPane.innerHTML = `
        <div class="transit-card">
          <div class="transit-header-row">
            <div class="transit-type">🛺 Meter Auto Rickshaw (1-3 Passengers)</div>
            <span class="transit-cost-pill">~₹${t.auto.estFareMeter} Total</span>
          </div>
          <div class="transit-detail-grid">
            <div class="detail-item">
              <div class="detail-label">Base Meter Rate (Sept 2026)</div>
              <div class="detail-val">₹27 (First 1.5 km)</div>
            </div>
            <div class="detail-item">
              <div class="detail-label">Subsequent Rate</div>
              <div class="detail-val">₹18.22 per km</div>
            </div>
            <div class="detail-item">
              <div class="detail-label">Estimated Meter Total</div>
              <div class="detail-val" style="color: #34d399;">₹${t.auto.estFareMeter}</div>
            </div>
            <div class="detail-item">
              <div class="detail-label">Night Tariff (12am-5am)</div>
              <div class="detail-val">+25% surcharge (~₹${Math.round(t.auto.estFareMeter * 1.25)})</div>
            </div>
          </div>
          <div class="transit-tip-box">
            <strong>Auto Rickshaw Tip:</strong> ${t.auto.tip} Always ensure driver turns on the electronic meter before leaving.
          </div>
        </div>
      `;
    }

    // 4. Sharing Tab
    const sharingPane = document.getElementById('tab-sharing');
    sharingPane.innerHTML = `
      <div class="transit-card">
        <div class="transit-header-row">
          <div class="transit-type">👥 ${t.sharingTransit.mode}</div>
          <span class="transit-cost-pill">₹${t.sharingTransit.farePerSeat} per seat</span>
        </div>
        <div class="transit-detail-grid">
          <div class="detail-item">
            <div class="detail-label">Fare Per Passenger</div>
            <div class="detail-val" style="color: #38bdf8;">₹${t.sharingTransit.farePerSeat} / seat</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Pickup Point</div>
            <div class="detail-val">${t.sharingTransit.pickupPoint}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Drop Destination</div>
            <div class="detail-val">${t.sharingTransit.dropPoint}</div>
          </div>
        </div>
        <div class="transit-tip-box">
          <strong>Sharing Transit Tip:</strong> ${t.sharingTransit.tip} Great for solo commuters who want to avoid waiting for a whole vehicle!
        </div>
      </div>
    `;

    // 5. Taxi Tab
    const taxiPane = document.getElementById('tab-taxi');
    taxiPane.innerHTML = `
      <div class="transit-card">
        <div class="transit-header-row">
          <div class="transit-type">🚕 Kaali Peeli & App Cabs</div>
          <span class="transit-cost-pill">~₹${t.taxi.estFare} (Kaali Peeli)</span>
        </div>
        <div class="transit-detail-grid">
          <div class="detail-item">
            <div class="detail-label">Kaali Peeli Base (Sept 2026)</div>
            <div class="detail-val">₹33 (First 1.5 km)</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Subsequent Rate</div>
            <div class="detail-val">₹21.90 per km</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Estimated Meter Fare</div>
            <div class="detail-val" style="color: #f59e0b;">₹${t.taxi.estFare}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Uber / Ola AC Cab</div>
            <div class="detail-val">₹${t.taxi.appCabFare} - ₹${t.taxi.appCabFare + 30}</div>
          </div>
        </div>
        <div class="transit-tip-box">
          <strong>Taxi Tip:</strong> ${t.taxi.tip}
        </div>
      </div>
    `;

    // 6. Family & Group Recommendation Tab
    const familyPane = document.getElementById('tab-family');
    familyPane.innerHTML = `
      <div class="transit-card" style="border-color: rgba(16, 185, 129, 0.4); background: rgba(16, 185, 129, 0.05);">
        <div class="transit-header-row">
          <div class="transit-type" style="color: #34d399;">👨‍👩‍👧‍👦 Family / Group Recommendation (3-5 Persons)</div>
          <span class="transit-cost-pill" style="background: rgba(16, 185, 129, 0.2); color: #34d399;">BEST CHOICE</span>
        </div>
        <div style="font-size: 1.15rem; font-weight: 800; color: #fff; margin-bottom: 8px;">
          ${t.familyGuide.bestMode}
        </div>
        <p style="font-size: 0.88rem; color: #cbd5e1; margin-bottom: 14px;">
          ${t.familyGuide.recommendedForFamily}
        </p>
        <div class="transit-detail-grid">
          <div class="detail-item">
            <div class="detail-label">Solo Traveler Best Cost</div>
            <div class="detail-val">₹${t.familyGuide.soloCostEst}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Family of 4 Total Cost</div>
            <div class="detail-val" style="color: #34d399;">₹${t.familyGuide.familyCostEst} total</div>
          </div>
        </div>
        <div class="transit-tip-box" style="background: rgba(16, 185, 129, 0.1); border-left-color: #10b981; color: #a7f3d0;">
          <strong>Family & Senior Tip:</strong> ${t.familyGuide.familyTip}
        </div>
      </div>
    `;
  }

  // Render Dynamic Chart.js in Modal
  function renderModalChart(place) {
    if (typeof Chart === 'undefined') {
      const container = document.querySelector('.modal-chart-box');
      if (container) {
        container.innerHTML = `
          <div style="font-size: 0.92rem; font-weight: 700; color: #f1f5f9; margin-bottom: 4px;">
            📊 Transit Fare vs Travel Time Summary
          </div>
          <div style="font-size: 0.82rem; color: #94a3b8; padding: 12px; background: rgba(255,255,255,0.03); border-radius: 8px;">
            ${place.transit.chartComparison.modes.map((m, i) => `<div><strong>${m}:</strong> ₹${place.transit.chartComparison.costs[i]} (${place.transit.chartComparison.times[i]} mins)</div>`).join('')}
          </div>
        `;
      }
      return;
    }

    const ctx = document.getElementById('modal-fare-chart').getContext('2d');
    if (modalChartInstance) {
      modalChartInstance.destroy();
    }

    const chartData = place.transit.chartComparison;

    modalChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: chartData.modes,
        datasets: [
          {
            label: 'Cost in ₹ (INR)',
            data: chartData.costs,
            backgroundColor: [
              'rgba(99, 102, 241, 0.8)',
              'rgba(52, 211, 153, 0.8)',
              'rgba(56, 189, 248, 0.8)',
              'rgba(245, 158, 11, 0.8)',
              'rgba(239, 68, 68, 0.8)',
              'rgba(16, 185, 129, 0.9)'
            ],
            borderColor: 'rgba(255, 255, 255, 0.2)',
            borderWidth: 1,
            borderRadius: 6,
            yAxisID: 'y'
          },
          {
            label: 'Travel Time (Mins)',
            data: chartData.times,
            type: 'line',
            borderColor: '#38bdf8',
            backgroundColor: 'rgba(56, 189, 248, 0.2)',
            borderWidth: 2,
            pointBackgroundColor: '#38bdf8',
            pointRadius: 4,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#cbd5e1', font: { size: 11, family: 'Plus Jakarta Sans' } }
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleColor: '#fff',
            bodyColor: '#cbd5e1',
            borderColor: 'rgba(255, 255, 255, 0.15)',
            borderWidth: 1,
            padding: 10
          }
        },
        scales: {
          x: {
            ticks: { color: '#94a3b8', font: { size: 10 } },
            grid: { display: false }
          },
          y: {
            type: 'linear',
            position: 'left',
            title: { display: true, text: 'Fare in ₹', color: '#94a3b8' },
            ticks: { color: '#94a3b8' },
            grid: { color: 'rgba(255, 255, 255, 0.05)' }
          },
          y1: {
            type: 'linear',
            position: 'right',
            title: { display: true, text: 'Time (Mins)', color: '#38bdf8' },
            ticks: { color: '#38bdf8' },
            grid: { display: false }
          }
        }
      }
    });
  }

  // Helper: get filtered stations for analytics charts
  function getAnalyticsStations(lineFilter) {
    return lineFilter === 'all'
      ? data.stations
      : data.stations.filter(s => s.line === lineFilter);
  }

  // Dashboard 6 Chart.js Visualizations (with Interactive Line Filtering)
  function initDashboardCharts() {
    // 1. Average Transit Fare Bar Chart
    const fareCtx = document.getElementById('fare-comparison-bar-chart').getContext('2d');
    fareComparisonChartInstance = new Chart(fareCtx, {
      type: 'bar',
      data: {
        labels: ['BEST Bus', 'Sharing Auto/Taxi', 'Meter Auto (Suburbs)', 'Kaali Peeli Taxi', 'App Cab (AC)'],
        datasets: [
          {
            label: 'Solo Person Cost (₹)',
            data: [10, 20, 45, 55, 135],
            backgroundColor: 'rgba(99, 102, 241, 0.85)',
            borderRadius: 6
          },
          {
            label: 'Family of 4 Total (₹)',
            data: [40, 80, 90, 55, 135],
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 11 } } },
          tooltip: { backgroundColor: 'rgba(15, 23, 42, 0.92)' }
        },
        scales: {
          x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display: false } },
          y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255, 255, 255, 0.05)' } }
        }
      }
    });

    // 2. Category Distribution Doughnut Chart
    const catCtx = document.getElementById('category-doughnut-chart').getContext('2d');
    categoryChartInstance = new Chart(catCtx, {
      type: 'doughnut',
      data: {
        labels: [],
        datasets: [{
          data: [],
          backgroundColor: ['#06b6d4', '#ff4b72', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'],
          borderWidth: 2,
          borderColor: '#0b101d'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 }
          }
        },
        cutout: '62%'
      }
    });

    // 3. Peak Hours & Station Crowd Density Line Chart
    const crowdCtx = document.getElementById('crowd-heatmap-chart').getContext('2d');
    crowdChartInstance = new Chart(crowdCtx, {
      type: 'line',
      data: {
        labels: ['6 AM', '8 AM (Rush)', '10 AM (Peak)', '12 PM', '2 PM (Calm)', '4 PM', '6 PM (Peak)', '8 PM (Rush)', '10 PM', '12 AM'],
        datasets: [{
          label: 'Mumbai Local Crowd Density Level (%)',
          data: [25, 88, 98, 45, 35, 52, 99, 86, 50, 20],
          borderColor: '#ff4b72',
          backgroundColor: 'rgba(255, 75, 114, 0.15)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#ff4b72',
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 11 } } },
          tooltip: {
            callbacks: {
              afterLabel: function(ctx) {
                if (ctx.parsed.y > 80) return '⚠️ Super Dense Peak Hours! Senior & Family caution.';
                if (ctx.parsed.y < 40) return '🟢 Recommended Relaxed Travel Time for Families.';
                return '🟡 Moderate commuter flow.';
              }
            }
          }
        },
        scales: {
          x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display: false } },
          y: { min: 0, max: 100, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255, 255, 255, 0.05)' } }
        }
      }
    });

    // 4. Station Safety & Infrastructure Radar Chart
    const safetyCtx = document.getElementById('station-safety-radar-chart').getContext('2d');
    safetyRadarChartInstance = new Chart(safetyCtx, {
      type: 'radar',
      data: {
        labels: ['Night Lighting', 'CCTV Coverage', 'RPF/GRP Presence', 'Women Commuter Safety', 'Last-Mile Availability'],
        datasets: [
          {
            label: 'Churchgate (WR)',
            data: [98, 96, 95, 96, 94],
            borderColor: '#ff4b72',
            backgroundColor: 'rgba(255, 75, 114, 0.2)',
            pointBackgroundColor: '#ff4b72'
          },
          {
            label: 'CSMT (CR/HR)',
            data: [99, 98, 98, 96, 95],
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.2)',
            pointBackgroundColor: '#f59e0b'
          },
          {
            label: 'Bandra (Suburban)',
            data: [95, 94, 92, 94, 98],
            borderColor: '#06b6d4',
            backgroundColor: 'rgba(6, 182, 212, 0.2)',
            pointBackgroundColor: '#06b6d4'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 10 } } }
        },
        scales: {
          r: {
            min: 70,
            max: 100,
            ticks: { display: false },
            grid: { color: 'rgba(255, 255, 255, 0.08)' },
            angleLines: { color: 'rgba(255, 255, 255, 0.08)' },
            pointLabels: { color: '#94a3b8', font: { size: 9 } }
          }
        }
      }
    });

    // 5. Daily Commuter Footfall vs Station Safety Matrix (Combo Chart)
    const footfallCanvas = document.getElementById('footfall-security-chart');
    if (footfallCanvas) {
      footfallSecurityChartInstance = new Chart(footfallCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: [],
          datasets: [
            {
              label: 'Daily Commuters (Lakhs)',
              data: [],
              backgroundColor: 'rgba(56, 189, 248, 0.78)',
              borderRadius: 5,
              yAxisID: 'y'
            },
            {
              label: 'Safety Score (/10)',
              data: [],
              type: 'line',
              borderColor: '#34d399',
              backgroundColor: 'rgba(52, 211, 153, 0.2)',
              borderWidth: 2.5,
              pointBackgroundColor: '#34d399',
              pointRadius: 4,
              yAxisID: 'y1'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#cbd5e1', font: { size: 10 } } },
            tooltip: { backgroundColor: 'rgba(15, 23, 42, 0.92)' }
          },
          scales: {
            x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display: false } },
            y: {
              type: 'linear',
              position: 'left',
              title: { display: true, text: 'Lakhs/Day', color: '#38bdf8', font: { size: 10 } },
              ticks: { color: '#94a3b8' },
              grid: { color: 'rgba(255, 255, 255, 0.05)' }
            },
            y1: {
              type: 'linear',
              position: 'right',
              min: 9.0,
              max: 10.0,
              title: { display: true, text: 'Safety /10', color: '#34d399', font: { size: 10 } },
              ticks: { color: '#34d399' },
              grid: { display: false }
            }
          }
        }
      });
    }

    // 6. Zone Attraction Density & Free-Entry Coverage (Polar Area Chart)
    const polarCanvas = document.getElementById('line-coverage-polar-chart');
    if (polarCanvas) {
      const linePlaces = { Western: 0, Central: 0, Harbour: 0 };
      const freeSpots = { count: 0 };
      let totalAvgRating = 0;
      let spotTotal = 0;

      data.stations.forEach(st => {
        const lineKey = st.line === 'western' ? 'Western' : (st.line === 'central' ? 'Central' : 'Harbour');
        linePlaces[lineKey] += st.places.length;
        st.places.forEach(p => {
          spotTotal++;
          totalAvgRating += p.rating;
          if (p.entryFee.toLowerCase().includes('free')) freeSpots.count++;
        });
      });

      lineCoverageChartInstance = new Chart(polarCanvas.getContext('2d'), {
        type: 'polarArea',
        data: {
          labels: [
            `Western Line (${linePlaces.Western} Spots)`,
            `Central Line (${linePlaces.Central} Spots)`,
            `Harbour Line (${linePlaces.Harbour} Spots)`,
            `Zero-Entry Free Spots (${freeSpots.count})`,
            `Avg Spot Rating (${(totalAvgRating / Math.max(1, spotTotal)).toFixed(1)}★ × 4)`
          ],
          datasets: [{
            data: [
              linePlaces.Western,
              linePlaces.Central,
              linePlaces.Harbour,
              freeSpots.count,
              Math.round((totalAvgRating / Math.max(1, spotTotal)) * 4)
            ],
            backgroundColor: [
              'rgba(255, 75, 114, 0.72)',
              'rgba(245, 158, 11, 0.72)',
              'rgba(6, 182, 212, 0.72)',
              'rgba(16, 185, 129, 0.72)',
              'rgba(99, 102, 241, 0.72)'
            ],
            borderColor: '#0b101d',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { color: '#cbd5e1', font: { size: 10 }, boxWidth: 10 }
            }
          },
          scales: {
            r: {
              ticks: { display: false },
              grid: { color: 'rgba(255, 255, 255, 0.08)' }
            }
          }
        }
      });
    }

    updateAnalyticsCharts('all');
  }

  // Dynamically refresh analytics charts when line filter is clicked
  function updateAnalyticsCharts(lineFilter) {
    const filtered = getAnalyticsStations(lineFilter);

    // Update Category Doughnut
    if (categoryChartInstance) {
      const catCounts = {};
      filtered.forEach(st => {
        st.places.forEach(p => {
          catCounts[p.category] = (catCounts[p.category] || 0) + 1;
        });
      });
      categoryChartInstance.data.labels = Object.keys(catCounts);
      categoryChartInstance.data.datasets[0].data = Object.values(catCounts);
      categoryChartInstance.update();
    }

    // Update Footfall vs Safety Matrix
    if (footfallSecurityChartInstance) {
      const sorted = [...filtered]
        .sort((a, b) => (parseInt(b.dailyFootfall.replace(/,/g, ''), 10) || 0) - (parseInt(a.dailyFootfall.replace(/,/g, ''), 10) || 0))
        .slice(0, 8);
      footfallSecurityChartInstance.data.labels = sorted.map(s => s.code);
      footfallSecurityChartInstance.data.datasets[0].data = sorted.map(s =>
        Number(((parseInt(s.dailyFootfall.replace(/,/g, ''), 10) || 250000) / 100000).toFixed(2))
      );
      footfallSecurityChartInstance.data.datasets[1].data = sorted.map(s => s.safety.score);
      footfallSecurityChartInstance.update();
    }

    // Update Crowd Density line curve slightly per line context
    if (crowdChartInstance) {
      const crowdCurves = {
        all: [25, 88, 98, 45, 35, 52, 99, 86, 50, 20],
        western: [28, 91, 97, 48, 38, 56, 98, 88, 54, 24],
        central: [30, 94, 99, 50, 40, 58, 100, 90, 52, 22],
        harbour: [18, 72, 84, 34, 26, 40, 85, 70, 38, 14]
      };
      crowdChartInstance.data.datasets[0].data = crowdCurves[lineFilter] || crowdCurves.all;
      crowdChartInstance.update();
    }

    const catDescEl = document.getElementById('cat-chart-desc');
    if (catDescEl) {
      const totalSpots = filtered.reduce((acc, s) => acc + s.places.length, 0);
      catDescEl.textContent = `Showing ${totalSpots} curated attractions across ${filtered.length} ${lineFilter === 'all' ? 'Mumbai network' : lineFilter.toUpperCase() + ' line'} stations`;
    }
  }

  // Killer Feature: Scam Shield Anti-Tampered Meter Auditor Engine
  function updateScamShieldAuditor() {
    const isAuto = state.shieldMode === 'auto';
    const dist = state.shieldKm;
    const charged = state.shieldCharged;
    const isNight = state.shieldNight;
    const nightMultiplier = isNight ? 1.25 : 1.0;

    let legalFare = 0;
    let formulaText = "";

    if (isAuto) {
      if (dist <= 1.5) {
        legalFare = 27;
        formulaText = "Minimum base fare (up to 1.5 km)";
      } else {
        const extraKm = dist - 1.5;
        legalFare = Math.round(27 + (extraKm * 18.22));
        formulaText = `₹27 base + (${extraKm.toFixed(1)} km × ₹18.22)`;
      }
    } else {
      // Taxi
      if (dist <= 1.5) {
        legalFare = 33;
        formulaText = "Minimum base fare (up to 1.5 km)";
      } else {
        const extraKm = dist - 1.5;
        legalFare = Math.round(33 + (extraKm * 21.90));
        formulaText = `₹33 base + (${extraKm.toFixed(1)} km × ₹21.90)`;
      }
    }

    if (isNight) {
      legalFare = Math.round(legalFare * nightMultiplier);
      formulaText += " + 25% night tariff";
    }

    const diff = charged - legalFare;
    const legalEl = document.getElementById('shield-legal-fare');
    const formulaEl = document.getElementById('shield-legal-formula');
    const driverEl = document.getElementById('shield-driver-fare');
    const diffEl = document.getElementById('shield-diff-text');
    const badgeEl = document.getElementById('shield-audit-badge');
    const verdictEl = document.getElementById('shield-verdict-desc');

    // LCD Meter Elements
    const lcdFareEl = document.getElementById('lcd-meter-fare');
    const lcdKmEl = document.getElementById('lcd-meter-km');

    if (lcdFareEl) lcdFareEl.textContent = String(legalFare).padStart(3, '0');
    if (lcdKmEl) lcdKmEl.textContent = `${dist.toFixed(1)} KM`;

    if (legalEl) legalEl.textContent = `₹${legalFare}`;
    if (formulaEl) formulaEl.textContent = formulaText;
    if (driverEl) driverEl.textContent = `₹${charged}`;

    if (diff <= 2 && diff >= -10) {
      badgeEl.className = 'audit-status-badge status-genuine';
      badgeEl.innerHTML = `<span>✅</span> GENUINE LEGAL METER FARE`;
      diffEl.textContent = diff === 0 ? "Exact match with Govt Tariff" : `Difference: ${diff > 0 ? '+' : ''}₹${diff} (Normal rounding)`;
      verdictEl.textContent = "Meter reading matches official MMRTA government gazette tariff within normal rounding margins. Safe to pay!";
    } else if (diff > 2) {
      badgeEl.className = 'audit-status-badge status-scam';
      badgeEl.innerHTML = `<span>🚨</span> OVERCHARGING / TAMPERED METER ALERT!`;
      diffEl.textContent = `Overcharged by: +₹${diff} above legal fare!`;
      verdictEl.innerHTML = `<strong style="color: #f87171;">Warning:</strong> Driver is demanding ₹${diff} more than the official gazette rate! Politely show this screen or dial <strong>1800-22-0110</strong> (MMRTA Grievance) or <strong>100</strong>.`;
    } else {
      badgeEl.className = 'audit-status-badge status-genuine';
      badgeEl.innerHTML = `<span>✅</span> DISCOUNTED / GENUINE FARE`;
      diffEl.textContent = `Driver asking ₹${Math.abs(diff)} less than meter`;
      verdictEl.textContent = "Fare is below or equal to legal tariff. Safe to pay!";
    }
  }

  // Live Calculator Engine
  function updateCalculator() {
    const dist = state.calcDistance;
    const pax = state.calcPassengers;
    const isSouth = state.calcIsSouthMumbai;
    const isNight = state.calcIsNight;
    const nightMultiplier = isNight ? 1.25 : 1.0;

    const busPerPax = dist <= 5 ? 10 : (dist <= 10 ? 15 : 20);
    const busTotal = busPerPax * pax;

    const sharePerPax = dist <= 2 ? 15 : (dist <= 4 ? 20 : 30);
    const shareTotal = sharePerPax * pax;

    let autoTotal = 0;
    let autoAvailable = !isSouth;
    if (autoAvailable) {
      const autoSingle = dist <= 1.5 ? 27 : Math.round(27 + ((dist - 1.5) * 18.22));
      const autoVehicles = Math.ceil(pax / 3);
      autoTotal = Math.round(autoSingle * nightMultiplier) * autoVehicles;
    }

    const taxiSingle = dist <= 1.5 ? 33 : Math.round(33 + ((dist - 1.5) * 21.90));
    const taxiVehicles = Math.ceil(pax / 4);
    const taxiTotal = Math.round(taxiSingle * nightMultiplier) * taxiVehicles;

    const cabSingle = Math.round((115 + (dist * 19)) * (isNight ? 1.2 : 1.0));
    const cabVehicles = Math.ceil(pax / 4);
    const cabTotal = cabSingle * cabVehicles;

    document.getElementById('calc-fare-bus').textContent = `₹${busTotal}`;
    document.getElementById('calc-bus-note').textContent = `(₹${busPerPax}/pax × ${pax})`;

    document.getElementById('calc-fare-sharing').textContent = `₹${shareTotal}`;
    document.getElementById('calc-share-note').textContent = `(₹${sharePerPax}/seat × ${pax})`;

    if (autoAvailable) {
      document.getElementById('calc-fare-auto').textContent = `₹${autoTotal}`;
      document.getElementById('calc-auto-note').textContent = `(${Math.ceil(pax/3)} Auto${pax > 3 ? 's' : ''})`;
      document.getElementById('calc-row-auto').style.opacity = '1';
    } else {
      document.getElementById('calc-fare-auto').textContent = `Banned in SoBo`;
      document.getElementById('calc-auto-note').textContent = `(Taxi Zone)`;
      document.getElementById('calc-row-auto').style.opacity = '0.5';
    }

    document.getElementById('calc-fare-taxi').textContent = `₹${taxiTotal}`;
    document.getElementById('calc-taxi-note').textContent = `(${Math.ceil(pax/4)} Taxi${pax > 4 ? 's' : ''})`;

    document.getElementById('calc-fare-cab').textContent = `₹${cabTotal}`;
    document.getElementById('calc-cab-note').textContent = `(${Math.ceil(pax/4)} AC Cab)`;

    let bestModeTitle = "";
    let bestModeTip = "";

    if (pax === 1) {
      if (dist <= 1.2) {
        bestModeTitle = "🚶 Walking (Free & Healthy)";
        bestModeTip = "Distance is under 1.2 km. Walking is fastest and avoids Mumbai road traffic!";
      } else if (dist <= 3) {
        bestModeTitle = `🚌 BEST Bus (₹${busPerPax}) or 👥 Sharing (₹${sharePerPax})`;
        bestModeTip = "Cheapest option for a solo traveler with frequent buses (₹10 Non-AC / ₹12 AC) and shared rides.";
      } else {
        bestModeTitle = autoAvailable ? `🛺 Meter Auto Rickshaw (~₹${autoTotal})` : `🚕 Kaali Peeli Taxi (~₹${taxiTotal})`;
        bestModeTip = "Quick and hassle-free direct ride with transparent Sept 2026 legal meter fare.";
      }
    } else if (autoAvailable && autoTotal <= taxiTotal && autoTotal <= shareTotal) {
      bestModeTitle = `🛺 Meter Auto Rickshaw (₹${autoTotal} Total)`;
      bestModeTip = `Taking 1 Auto Rickshaw saves ₹${shareTotal - autoTotal} compared to buying ${pax} individual sharing tickets, with door-to-door comfort!`;
    } else if (taxiTotal < shareTotal && (!autoAvailable || taxiTotal < autoTotal)) {
      bestModeTitle = `🚕 Kaali Peeli Taxi (₹${taxiTotal} Total for ${pax})`;
      bestModeTip = `1 Kaali Peeli Taxi holds all ${pax} passengers for just ₹${taxiTotal} total — cheaper than ${pax} sharing seats (₹${shareTotal})${autoAvailable ? ` or 2 Autos (₹${autoTotal})` : ''}!`;
    } else {
      bestModeTitle = `🚌 BEST Bus (₹${busTotal} Total for ${pax})`;
      bestModeTip = `Most economical group rate at ₹${busPerPax}/person!`;
    }

    document.getElementById('calc-rec-mode').textContent = bestModeTitle;
    document.getElementById('calc-rec-tip').textContent = bestModeTip;

    // Update Real-Time Calculator Chart.js
    updateCalculatorLiveChart(pax, {
      busTotal,
      shareTotal,
      autoTotal: autoAvailable ? autoTotal : 0,
      taxiTotal,
      cabTotal,
      autoAvailable
    });
  }

  function updateCalculatorLiveChart(pax, totals) {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById('calc-live-chart');
    if (!canvas) return;

    const labels = totals.autoAvailable
      ? ['BEST Bus', 'Sharing', 'Meter Auto', 'Kaali Peeli', 'App Cab']
      : ['BEST Bus', 'Sharing', 'Kaali Peeli', 'App Cab'];
    const groupCosts = totals.autoAvailable
      ? [totals.busTotal, totals.shareTotal, totals.autoTotal, totals.taxiTotal, totals.cabTotal]
      : [totals.busTotal, totals.shareTotal, totals.taxiTotal, totals.cabTotal];
    const perPersonCosts = groupCosts.map(c => Math.round(c / Math.max(1, pax)));
    const colors = totals.autoAvailable
      ? ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']
      : ['#6366f1', '#06b6d4', '#f59e0b', '#ef4444'];

    if (!calcLiveChartInstance) {
      calcLiveChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Total Group Cost (₹)',
              data: groupCosts,
              backgroundColor: colors,
              borderRadius: 5
            },
            {
              label: 'Cost Per Person (₹)',
              data: perPersonCosts,
              type: 'line',
              borderColor: '#38bdf8',
              backgroundColor: 'rgba(56, 189, 248, 0.25)',
              borderWidth: 2,
              pointBackgroundColor: '#38bdf8',
              pointRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#cbd5e1', font: { size: 10 } } },
            tooltip: { backgroundColor: 'rgba(15, 23, 42, 0.92)' }
          },
          scales: {
            x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display: false } },
            y: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(255, 255, 255, 0.05)' } }
          }
        }
      });
    } else {
      calcLiveChartInstance.data.labels = labels;
      calcLiveChartInstance.data.datasets[0].data = groupCosts;
      calcLiveChartInstance.data.datasets[0].backgroundColor = colors;
      calcLiveChartInstance.data.datasets[1].data = perPersonCosts;
      calcLiveChartInstance.update();
    }
  }

  // Event Listeners for 100% Interactivity
  function setupEventListeners() {
    // Quick Station Jump Bar (Click to scroll and pulse card)
    document.querySelectorAll('.station-jump-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const stationId = chip.getAttribute('data-station');
        if (stationId) window.jumpToStation(stationId);
      });
    });

    // Analytics line filter pills
    document.querySelectorAll('.analytics-filter-btn[data-analytics-line]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.analytics-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const line = btn.getAttribute('data-analytics-line');
        state.analyticsLineFilter = line;
        updateAnalyticsCharts(line);
        showToast(`Analytics filtered: ${btn.textContent.trim()}`, '📊');
      });
    });

    // Subway Schematic Track Station Stops (Click to jump)
    document.querySelectorAll('.track-station-stop[data-station]').forEach(stop => {
      stop.addEventListener('click', () => {
        const stationId = stop.getAttribute('data-station');
        if (stationId) window.jumpToStation(stationId);
      });
    });

    // Line Overview Hero Cards (Click to filter)
    document.querySelectorAll('[data-filter-line]').forEach(el => {
      el.addEventListener('click', () => {
        const line = el.getAttribute('data-filter-line');
        state.selectedLine = line;
        lineBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-line') === line));
        renderStations();
        const grid = document.getElementById('stations');
        if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast(`Filtered by ${line.toUpperCase()} Line!`, '🚊');
      });
    });

    // Ticker click
    const ticker = document.getElementById('live-ticker-banner');
    if (ticker) {
      ticker.addEventListener('click', () => {
        showToast('Mumbai Local Network is operating normally with 3-minute peak headway.', '🟢');
      });
    }

    // Helpline chips click to copy
    document.querySelectorAll('.helpline-chip[data-copy]').forEach(chip => {
      chip.addEventListener('click', () => {
        const num = chip.getAttribute('data-copy');
        copyToClipboard(num, `Helpline ${num} copied! Dialing...`);
        window.location.href = `tel:${num}`;
      });
    });

    // Scam Shield controls
    if (shieldModeAuto && shieldModeTaxi) {
      shieldModeAuto.addEventListener('click', () => {
        state.shieldMode = 'auto';
        shieldModeAuto.classList.add('active');
        shieldModeTaxi.classList.remove('active');
        updateScamShieldAuditor();
      });
      shieldModeTaxi.addEventListener('click', () => {
        state.shieldMode = 'taxi';
        shieldModeTaxi.classList.add('active');
        shieldModeAuto.classList.remove('active');
        updateScamShieldAuditor();
      });
    }

    if (shieldInputKm) {
      shieldInputKm.addEventListener('input', (e) => {
        state.shieldKm = parseFloat(e.target.value) || 1.0;
        updateScamShieldAuditor();
      });
    }

    if (shieldInputCharged) {
      shieldInputCharged.addEventListener('input', (e) => {
        state.shieldCharged = parseFloat(e.target.value) || 0;
        updateScamShieldAuditor();
      });
    }

    if (shieldToggleNight) {
      shieldToggleNight.addEventListener('click', () => {
        state.shieldNight = !state.shieldNight;
        shieldToggleNight.classList.toggle('active', state.shieldNight);
        updateScamShieldAuditor();
      });
    }

    const shieldCopyBtn = document.getElementById('shield-copy-report-btn');
    if (shieldCopyBtn) {
      shieldCopyBtn.addEventListener('click', () => {
        const text = `🛡️ Mumbai Fare Audit (${state.shieldMode.toUpperCase()}): Distance ${state.shieldKm} km | Govt Legal Tariff: ${document.getElementById('shield-legal-fare').textContent} | Driver Charged: ${document.getElementById('shield-driver-fare').textContent} | Status: ${document.getElementById('shield-audit-badge').textContent.trim()}`;
        copyToClipboard(text, 'Audit Report copied to clipboard!');
      });
    }

    // Share Calculator WhatsApp Plan
    const shareCalcBtn = document.getElementById('btn-share-calc-plan');
    if (shareCalcBtn) {
      shareCalcBtn.addEventListener('click', () => {
        const text = `🚆 Mumbai Transit Cost for ${state.calcPassengers} People (${state.calcDistance} km): Recommended: ${document.getElementById('calc-rec-mode').textContent} | Auto: ${document.getElementById('calc-fare-auto').textContent} | Taxi: ${document.getElementById('calc-fare-taxi').textContent} | BEST Bus: ${document.getElementById('calc-fare-bus').textContent}`;
        copyToClipboard(text, 'Group Fare summary copied for WhatsApp!');
      });
    }

    // Share Modal Trip Plan
    const copyPlanBtn = document.getElementById('modal-copy-plan-btn');
    if (copyPlanBtn) {
      copyPlanBtn.addEventListener('click', () => {
        if (!state.activeModalPlace) return;
        const p = state.activeModalPlace.place;
        const s = state.activeModalPlace.station;
        const text = `📍 Destination: ${p.name} from ${s.name} Station (${s.lineName}): Door Opens: ${s.doorSideArrival.split(';')[0]} | Best Mode: ${p.transit.familyGuide.bestMode} | Auto: ₹${p.transit.auto.estFareMeter} | Taxi: ₹${p.transit.taxi.estFare} | BEST Bus: ₹${p.transit.bus.fareSolo} | RPF Helpline: 139`;
        copyToClipboard(text, `Trip plan for ${p.name} copied!`);
      });
    }

    // Line filters
    lineBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        lineBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.selectedLine = btn.getAttribute('data-line');
        renderStations();
        showToast(`Line filter: ${btn.textContent.trim()}`, '🚊');
      });
    });

    // Category filters
    catBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        catBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.selectedCategory = btn.getAttribute('data-category');
        renderStations();
        showToast(`Category filter: ${btn.textContent.trim()}`, '🏖️');
      });
    });

    // Search input
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderStations();
    });

    // Modal close
    modalCloseBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    // SOS Modal
    if (openSosBtn) {
      openSosBtn.addEventListener('click', () => {
        sosModal.classList.add('open');
        document.body.style.overflow = 'hidden';
      });
    }
    if (closeSosBtn) {
      closeSosBtn.addEventListener('click', () => {
        sosModal.classList.remove('open');
        document.body.style.overflow = 'auto';
      });
    }
    if (sosModal) {
      sosModal.addEventListener('click', (e) => {
        if (e.target === sosModal) {
          sosModal.classList.remove('open');
          document.body.style.overflow = 'auto';
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        if (sosModal) sosModal.classList.remove('open');
      }
    });

    // Modal Transit Tabs
    const modalTabBtns = document.querySelectorAll('.modal-tab-btn');
    modalTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        modalTabBtns.forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        
        btn.classList.add('active');
        const targetTab = btn.getAttribute('data-tab');
        document.getElementById(`tab-${targetTab}`).classList.add('active');
      });
    });

    // Calculator inputs
    calcDistInput.addEventListener('input', (e) => {
      state.calcDistance = parseFloat(e.target.value);
      calcDistVal.textContent = `${state.calcDistance} km`;
      updateCalculator();
    });

    calcPaxInput.addEventListener('input', (e) => {
      state.calcPassengers = parseInt(e.target.value);
      calcPaxVal.textContent = `${state.calcPassengers} Person${state.calcPassengers > 1 ? 's' : ''}`;
      updateCalculator();
    });

    toggleSouthMumbai.addEventListener('click', () => {
      state.calcIsSouthMumbai = !state.calcIsSouthMumbai;
      toggleSouthMumbai.classList.toggle('active', state.calcIsSouthMumbai);
      updateCalculator();
      showToast(state.calcIsSouthMumbai ? 'South Mumbai Mode (Taxis Only)' : 'Suburban Mode (Autos Allowed)', '🏙️');
    });

    toggleNight.addEventListener('click', () => {
      state.calcIsNight = !state.calcIsNight;
      toggleNight.classList.toggle('active', state.calcIsNight);
      updateCalculator();
      showToast(state.calcIsNight ? 'Night Tariff (+25%) Applied' : 'Day Regular Tariff', '🌙');
    });
  }

  function closeModal() {
    modalOverlay.classList.remove('open');
    document.body.style.overflow = 'auto';
  }

  init();
});
