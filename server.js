// Mumbai Local Transit Explorer - Zero-Dependency High Performance Node.js Server
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const mumbaiTransitData = require('./data/mumbaiData');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

const requestHandler = (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Handle CORS Preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  // --- REST API ROUTES ---

  // 1. GET /api/lines
  if (method === 'GET' && pathname === '/api/lines') {
    return sendJson(res, 200, {
      lines: mumbaiTransitData.metroLines,
      tariffs: mumbaiTransitData.transitTariffs
    });
  }

  // 2. GET /api/stations
  if (method === 'GET' && pathname === '/api/stations') {
    const line = parsedUrl.query.line;
    const search = parsedUrl.query.search;
    let stations = [...mumbaiTransitData.stations];

    if (line && line !== 'all') {
      stations = stations.filter(s => s.line.toLowerCase() === line.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase().trim();
      stations = stations.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.zone.toLowerCase().includes(q) ||
        s.places.some(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      );
    }

    return sendJson(res, 200, {
      total: stations.length,
      stations
    });
  }

  // 3. GET /api/stations/:id
  if (method === 'GET' && pathname.startsWith('/api/stations/')) {
    const stationId = pathname.replace('/api/stations/', '').trim();
    const station = mumbaiTransitData.stations.find(s => s.id.toLowerCase() === stationId.toLowerCase());
    if (!station) {
      return sendJson(res, 404, { error: 'Station not found' });
    }
    return sendJson(res, 200, station);
  }

  // 4. GET /api/places
  if (method === 'GET' && pathname === '/api/places') {
    const { category, stationId } = parsedUrl.query;
    let allPlaces = [];

    mumbaiTransitData.stations.forEach(st => {
      st.places.forEach(p => {
        allPlaces.push({
          ...p,
          stationId: st.id,
          stationName: st.name,
          stationLine: st.line,
          stationZone: st.zone,
          stationAutoAllowed: st.autoAllowed
        });
      });
    });

    if (stationId) {
      allPlaces = allPlaces.filter(p => p.stationId.toLowerCase() === stationId.toLowerCase());
    }

    if (category && category !== 'all') {
      allPlaces = allPlaces.filter(p => p.category.toLowerCase().includes(category.toLowerCase()));
    }

    return sendJson(res, 200, {
      total: allPlaces.length,
      places: allPlaces
    });
  }

  // 5. POST /api/fare-calculator
  if (method === 'POST' && pathname === '/api/fare-calculator') {
    let bodyStr = '';
    req.on('data', chunk => { bodyStr += chunk; });
    req.on('end', () => {
      try {
        const body = bodyStr ? JSON.parse(bodyStr) : {};
        const dist = parseFloat(body.distanceKm) || 2.0;
        const pax = parseInt(body.passengers) || 1;
        const isSouthMumbai = Boolean(body.isSouthMumbai);
        const isNight = Boolean(body.isNight);
        const nightMultiplier = isNight ? 1.25 : 1.0;

        const busCostPerPerson = dist <= 5 ? 10 : (dist <= 10 ? 15 : 20);
        const totalBusCost = busCostPerPerson * pax;

        const sharingPerPerson = dist <= 2 ? 15 : (dist <= 4 ? 20 : 30);
        const totalSharingCost = sharingPerPerson * pax;

        let autoAvailable = !isSouthMumbai;
        let autoFare = 0;
        const autoVehiclesNeeded = Math.ceil(pax / 3);
        if (autoAvailable) {
          if (dist <= 1.5) {
            autoFare = 27;
          } else {
            autoFare = Math.round(27 + ((dist - 1.5) * 18.22));
          }
          autoFare = Math.round(autoFare * nightMultiplier);
        }
        const totalAutoCost = autoFare * autoVehiclesNeeded;

        let taxiFare = 0;
        const taxiVehiclesNeeded = Math.ceil(pax / 4);
        if (dist <= 1.5) {
          taxiFare = 33;
        } else {
          taxiFare = Math.round(33 + ((dist - 1.5) * 21.90));
        }
        taxiFare = Math.round(taxiFare * nightMultiplier);
        const totalTaxiCost = taxiFare * taxiVehiclesNeeded;

        const appCabBase = Math.round((110 + (dist * 18)) * (isNight ? 1.2 : 1.0));
        const appCabVehicles = Math.ceil(pax / 4);
        const totalAppCabCost = appCabBase * appCabVehicles;

        let bestMode = "";
        let savingsMessage = "";
        if (pax === 1) {
          bestMode = dist <= 1.2 ? "Walking (₹0)" : (dist <= 3 ? `BEST Bus (₹${busCostPerPerson}) or Share (₹${sharingPerPerson})` : `Meter Auto (₹${autoFare})`);
        } else if (pax >= 3 && autoAvailable && (totalAutoCost <= totalSharingCost || totalAutoCost < 100)) {
          bestMode = `Meter Auto Rickshaw (₹${totalAutoCost} total for group)`;
          savingsMessage = `Auto is cheaper than buying ${pax} separate sharing tickets!`;
        } else if (pax >= 3 && isSouthMumbai) {
          bestMode = `Kaali Peeli Taxi (₹${totalTaxiCost} total for ${pax} people)`;
          savingsMessage = `Cheaper and faster than buying ${pax} sharing taxi seats (₹${totalSharingCost})!`;
        } else {
          bestMode = autoAvailable ? `Meter Auto (₹${totalAutoCost})` : `Kaali Peeli Taxi (₹${totalTaxiCost})`;
        }

        return sendJson(res, 200, {
          distanceKm: dist,
          passengers: pax,
          isSouthMumbai,
          isNight,
          comparison: [
            { mode: "BEST Bus", unitCost: busCostPerPerson, totalCost: totalBusCost, note: `₹${busCostPerPerson}/ticket × ${pax}` },
            { mode: isSouthMumbai ? "Shared Taxi" : "Shared Auto", unitCost: sharingPerPerson, totalCost: totalSharingCost, note: `₹${sharingPerPerson}/seat × ${pax}` },
            { mode: "Meter Auto Rickshaw", unitCost: autoFare, totalCost: totalAutoCost, available: autoAvailable, note: autoAvailable ? `${autoVehiclesNeeded} auto(s) needed` : "Prohibited in South Mumbai" },
            { mode: "Kaali Peeli Taxi", unitCost: taxiFare, totalCost: totalTaxiCost, available: true, note: `${taxiVehiclesNeeded} taxi(s) needed` },
            { mode: "App Cab (Uber/Ola AC)", unitCost: appCabBase, totalCost: totalAppCabCost, available: true, note: "Doorstep pickup" }
          ],
          familyRecommendation: {
            bestMode,
            savingsMessage,
            estimatedTimeMins: Math.round(5 + (dist * 3.5))
          }
        });
      } catch (err) {
        return sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
    });
    return;
  }

  // 6. GET /api/stats
  if (method === 'GET' && pathname === '/api/stats') {
    let totalPlaces = 0;
    const lineCounts = { western: 0, central: 0, harbour: 0 };
    const categoryCounts = {};

    mumbaiTransitData.stations.forEach(st => {
      lineCounts[st.line] = (lineCounts[st.line] || 0) + st.places.length;
      st.places.forEach(p => {
        totalPlaces++;
        categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
      });
    });

    return sendJson(res, 200, {
      totalStations: mumbaiTransitData.stations.length,
      totalPlaces,
      lineCounts,
      categoryCounts
    });
  }

  // --- STATIC FILE SERVING ---
  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        return res.end('Internal Server Error');
      }

      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache'
      });
      res.end(content);
    });
  });
};

const server = http.createServer(requestHandler);

function startServer(port = PORT) {
  server.listen(port, '0.0.0.0', () => {
    console.log(`🚆 [Pratyush • Aamchi Safar] running at http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} in use, trying port ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

if (require.main === module) {
  startServer(Number(process.env.PORT) || 3000);
}

module.exports = requestHandler;
