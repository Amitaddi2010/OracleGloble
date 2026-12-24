// Builds src/data/cities.json from GeoNames cities15000.txt (CC BY 4.0, geonames.org).
// Usage: node scripts/build-cities.mjs <path to cities15000.txt>
import { readFileSync, writeFileSync } from 'node:fs';

const countries = new Intl.DisplayNames(['en'], { type: 'region' });
const zones = new Map();
const zoneIndex = (tz) => {
  if (!zones.has(tz)) {
    new Intl.DateTimeFormat('en-US', { timeZone: tz }); // throws on an unknown zone
    zones.set(tz, zones.size);
  }
  return zones.get(tz);
};

// Older names people still type
const ALIASES = {
  Mumbai: 'Bombay', Kolkata: 'Calcutta', Chennai: 'Madras', Bengaluru: 'Bangalore',
  Pune: 'Poona', Varanasi: 'Banaras Benares', Prayagraj: 'Allahabad', Kochi: 'Cochin',
  Thiruvananthapuram: 'Trivandrum', Gurugram: 'Gurgaon', Vadodara: 'Baroda',
  Mysuru: 'Mysore', Mangaluru: 'Mangalore', Hubballi: 'Hubli', Visakhapatnam: 'Vizag',
  Tiruchirappalli: 'Trichy', Puducherry: 'Pondicherry',
};

const cities = readFileSync(process.argv[2], 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const f = line.split('\t');
    return {
      name: f[2] || f[1], lat: Number(f[4]), lon: Number(f[5]),
      country: f[8], region: f[10], population: Number(f[14]), tz: f[17],
    };
  })
  .filter((c) => c.name && c.tz && Number.isFinite(c.lat) && Number.isFinite(c.lon))
  .sort((a, b) => b.population - a.population);

const label = (c) =>
  [c.name, c.country === 'US' ? c.region : null, countries.of(c.country) ?? c.country]
    .filter(Boolean)
    .join(', ');

const seen = new Set();
const rows = cities.map((c) => {
  let text = label(c);
  // Same name twice in one country: the smaller one also shows its position
  if (seen.has(text)) text = `${text} (${c.lat.toFixed(2)}, ${c.lon.toFixed(2)})`;
  seen.add(text);
  const row = [text, Math.round(c.lat * 100) / 100, Math.round(c.lon * 100) / 100, zoneIndex(c.tz)];
  if (ALIASES[c.name]) row.push(ALIASES[c.name]);
  return row;
});

writeFileSync('src/data/cities.json', JSON.stringify({ zones: [...zones.keys()], rows }));
console.log(`${rows.length} cities, ${zones.size} time zones`);
