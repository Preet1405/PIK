// Shop Origin: Sachin Novelty, Avishkar Towers, Borivali West, Mumbai 400092
export const SHOP_ORIGIN = {
  name: 'Borivali West (400092)',
  lat: 19.2307,
  lon: 72.8567
};

// Accurate lat/lon coordinates for Mumbai, Mira-Bhayandar, Thane, Vasai-Virar & Navi Mumbai pincodes
const MUMBAI_MMR_PINCODES = {
  // Borivali / Dahisar / Kandivali
  '400092': { area: 'Borivali West', lat: 19.2307, lon: 72.8567 },
  '400091': { area: 'Borivali West (Goraipada/Gorai)', lat: 19.2345, lon: 72.8331 },
  '400103': { area: 'Borivali West (IC Colony)', lat: 19.2481, lon: 72.8529 },
  '400066': { area: 'Borivali East', lat: 19.2288, lon: 72.8679 },
  '400068': { area: 'Dahisar East / West', lat: 19.2575, lon: 72.8623 },
  '400067': { area: 'Kandivali West', lat: 19.2084, lon: 72.8422 },
  '400101': { area: 'Kandivali East', lat: 19.2045, lon: 72.8712 },
  // Malad / Goregaon
  '400064': { area: 'Malad West', lat: 19.1874, lon: 72.8422 },
  '400095': { area: 'Malad West (Malvani/Madh)', lat: 19.1903, lon: 72.8112 },
  '400097': { area: 'Malad East', lat: 19.1828, lon: 72.8599 },
  '400062': { area: 'Goregaon West', lat: 19.1645, lon: 72.8458 },
  '400104': { area: 'Goregaon West (Bangur Nagar)', lat: 19.1691, lon: 72.8384 },
  '400063': { area: 'Goregaon East', lat: 19.1663, lon: 72.8654 },
  '400065': { area: 'Goregaon East (Aarey)', lat: 19.1567, lon: 72.8825 },
  // Jogeshwari / Andheri / Vile Parle
  '400102': { area: 'Jogeshwari West / Oshiwara', lat: 19.1422, lon: 72.8373 },
  '400060': { area: 'Jogeshwari East', lat: 19.1375, lon: 72.8562 },
  '400053': { area: 'Andheri West (Versova/Lokhandwala)', lat: 19.1319, lon: 72.8235 },
  '400058': { area: 'Andheri West', lat: 19.1197, lon: 72.8464 },
  '400069': { area: 'Andheri East', lat: 19.1156, lon: 72.8594 },
  '400093': { area: 'Andheri East (Chakala/MIDC)', lat: 19.1157, lon: 72.8712 },
  '400059': { area: 'Andheri East (Marol/Sakinaka)', lat: 19.1086, lon: 72.8819 },
  '400047': { area: 'Andheri East (SEEPZ)', lat: 19.1243, lon: 72.8752 },
  '400099': { area: 'Sahar / Airport', lat: 19.0974, lon: 72.8672 },
  '400056': { area: 'Vile Parle West', lat: 19.1032, lon: 72.8427 },
  '400057': { area: 'Vile Parle East', lat: 19.0998, lon: 72.8548 },
  '400049': { area: 'Juhu', lat: 19.0988, lon: 72.8264 },
  // Santacruz / Khar / Bandra / Kurla / Chembur
  '400054': { area: 'Santacruz West', lat: 19.0837, lon: 72.8357 },
  '400055': { area: 'Santacruz East', lat: 19.0815, lon: 72.8518 },
  '400052': { area: 'Khar West / East', lat: 19.0706, lon: 72.8339 },
  '400050': { area: 'Bandra West', lat: 19.0596, lon: 72.8295 },
  '400051': { area: 'Bandra East / BKC', lat: 19.0637, lon: 72.8562 },
  '400098': { area: 'Kalina / Vidyanagari', lat: 19.0728, lon: 72.8633 },
  '400070': { area: 'Kurla West / East', lat: 19.0726, lon: 72.8845 },
  '400024': { area: 'Kurla East / Nehru Nagar', lat: 19.0638, lon: 72.8832 },
  '400071': { area: 'Chembur', lat: 19.0522, lon: 72.9005 },
  '400074': { area: 'Chembur (Mahul/RCF)', lat: 19.0355, lon: 72.8998 },
  '400089': { area: 'Chembur (Tilak Nagar)', lat: 19.0666, lon: 72.8975 },
  // Central Suburbs: Powai / Ghatkopar / Vikhroli / Bhandup / Mulund
  '400072': { area: 'Powai / Chandivali', lat: 19.1112, lon: 72.8936 },
  '400076': { area: 'Powai (IIT/Hiranandani)', lat: 19.1243, lon: 72.9125 },
  '400087': { area: 'Powai / Vihar Lake', lat: 19.1332, lon: 72.9056 },
  '400077': { area: 'Ghatkopar East', lat: 19.0795, lon: 72.9082 },
  '400086': { area: 'Ghatkopar West', lat: 19.0861, lon: 72.9035 },
  '400084': { area: 'Ghatkopar West (Barve Nagar)', lat: 19.0928, lon: 72.9031 },
  '400075': { area: 'Ghatkopar East (Pant Nagar)', lat: 19.0835, lon: 72.9142 },
  '400079': { area: 'Vikhroli East', lat: 19.1066, lon: 72.9301 },
  '400083': { area: 'Vikhroli West', lat: 19.1105, lon: 72.9225 },
  '400042': { area: 'Kanjurmarg East', lat: 19.1282, lon: 72.9367 },
  '400078': { area: 'Bhandup West / East', lat: 19.1469, lon: 72.9355 },
  '400082': { area: 'Mulund West (Nahur)', lat: 19.1604, lon: 72.9461 },
  '400080': { area: 'Mulund West', lat: 19.1726, lon: 72.9565 },
  '400081': { area: 'Mulund East', lat: 19.1674, lon: 72.9636 },
  // Dadar / Mahim / Sion / Wadala / Matunga / Worli / Lower Parel
  '400016': { area: 'Mahim', lat: 19.0419, lon: 72.8421 },
  '400017': { area: 'Dharavi', lat: 19.0422, lon: 72.8548 },
  '400022': { area: 'Sion', lat: 19.0434, lon: 72.8634 },
  '400019': { area: 'Matunga East', lat: 19.0273, lon: 72.8559 },
  '400028': { area: 'Dadar West', lat: 19.0213, lon: 72.8424 },
  '400014': { area: 'Dadar East', lat: 19.0178, lon: 72.8478 },
  '400031': { area: 'Wadala', lat: 19.0169, lon: 72.8594 },
  '400025': { area: 'Prabhadevi', lat: 19.0144, lon: 72.8287 },
  '400018': { area: 'Worli', lat: 19.0091, lon: 72.8155 },
  '400030': { area: 'Worli Sea Face', lat: 19.0012, lon: 72.8147 },
  '400013': { area: 'Lower Parel', lat: 18.9977, lon: 72.8315 },
  '400012': { area: 'Parel / Lalbaug', lat: 19.0008, lon: 72.8404 },
  '400033': { area: 'Cotton Green / Sewri', lat: 18.9912, lon: 72.8474 },
  '400015': { area: 'Sewri', lat: 18.9985, lon: 72.8569 },
  // South Mumbai
  '400011': { area: 'Jacob Circle / Mahalaxmi', lat: 18.9834, lon: 72.8266 },
  '400034': { area: 'Tardeo / Haji Ali', lat: 18.9729, lon: 72.8118 },
  '400026': { area: 'Malabar Hill / Breach Candy', lat: 18.9639, lon: 72.8056 },
  '400006': { area: 'Malabar Hill / Walkeshwar', lat: 18.9535, lon: 72.7966 },
  '400007': { area: 'Grant Road / Nana Chowk', lat: 18.9633, lon: 72.8143 },
  '400008': { area: 'Mumbai Central / Nagpada', lat: 18.9696, lon: 72.8245 },
  '400027': { area: 'Byculla', lat: 18.9756, lon: 72.8345 },
  '400010': { area: 'Mazgaon', lat: 18.9682, lon: 72.8439 },
  '400004': { area: 'Girgaon / Charni Road', lat: 18.9547, lon: 72.8168 },
  '400002': { area: 'Kalbadevi / Marine Lines', lat: 18.9478, lon: 72.8281 },
  '400003': { area: 'Masjid Bunder / Crawford Market', lat: 18.9511, lon: 72.8355 },
  '400009': { area: 'Dongri / Chinchbunder', lat: 18.9585, lon: 72.8396 },
  '400020': { area: 'Churchgate', lat: 18.9322, lon: 72.8264 },
  '400001': { area: 'Fort / CSMT', lat: 18.9349, lon: 72.8364 },
  '400021': { area: 'Nariman Point', lat: 18.9256, lon: 72.8242 },
  '400005': { area: 'Colaba / Cuffe Parade', lat: 18.9067, lon: 72.8147 },
  // Mira-Bhayandar / Vasai-Virar
  '401107': { area: 'Mira Road East', lat: 19.2813, lon: 72.8744 },
  '401105': { area: 'Bhayandar East', lat: 19.3054, lon: 72.8594 },
  '401101': { area: 'Bhayandar West', lat: 19.3012, lon: 72.8481 },
  '401201': { area: 'Vasai West', lat: 19.3651, lon: 72.8118 },
  '401202': { area: 'Vasai West (Manickpur)', lat: 19.3812, lon: 72.8299 },
  '401208': { area: 'Vasai East', lat: 19.3919, lon: 72.8589 },
  '401209': { area: 'Nalasopara East', lat: 19.4192, lon: 72.8321 },
  '401203': { area: 'Nalasopara West', lat: 19.4184, lon: 72.8146 },
  '401303': { area: 'Virar West', lat: 19.4559, lon: 72.8012 },
  '401305': { area: 'Virar East', lat: 19.4551, lon: 72.8286 },
  // Thane
  '400601': { area: 'Thane West', lat: 19.1941, lon: 72.9718 },
  '400602': { area: 'Thane West (Naupada)', lat: 19.1904, lon: 72.9675 },
  '400603': { area: 'Thane East', lat: 19.1856, lon: 72.9806 },
  '400604': { area: 'Thane West (Wagle Estate)', lat: 19.1965, lon: 72.9482 },
  '400606': { area: 'Thane West (Pokhran)', lat: 19.2183, lon: 72.9628 },
  '400607': { area: 'Thane West (Ghodbunder/Hiranandani)', lat: 19.2473, lon: 72.9762 },
  '400610': { area: 'Thane West (Kasarvadavali)', lat: 19.2662, lon: 72.9685 },
  '400615': { area: 'Thane West (Ovala/Gaimukh)', lat: 19.2804, lon: 72.9522 },
  // Navi Mumbai
  '400708': { area: 'Airoli (Navi Mumbai)', lat: 19.1591, lon: 72.9986 },
  '400701': { area: 'Ghansoli (Navi Mumbai)', lat: 19.1243, lon: 72.9994 },
  '400709': { area: 'Kopar Khairane (Navi Mumbai)', lat: 19.1031, lon: 73.0053 },
  '400703': { area: 'Vashi (Navi Mumbai)', lat: 19.0771, lon: 72.9986 },
  '400705': { area: 'Sanpada / Turbhe (Navi Mumbai)', lat: 19.0644, lon: 73.0123 },
  '400706': { area: 'Nerul (Navi Mumbai)', lat: 19.0338, lon: 73.0196 },
  '400614': { area: 'CBD Belapur (Navi Mumbai)', lat: 19.0178, lon: 73.0375 },
  '410210': { area: 'Kharghar (Navi Mumbai)', lat: 19.0473, lon: 73.0699 },
  '410206': { area: 'Panvel (Navi Mumbai)', lat: 18.9894, lon: 73.1175 }
};

// Locality name fallback when user types address/city before or without exact pincode
const AREA_NAME_FALLBACKS = [
  { keywords: ['borivali'], ref: MUMBAI_MMR_PINCODES['400092'] },
  { keywords: ['dahisar'], ref: MUMBAI_MMR_PINCODES['400068'] },
  { keywords: ['kandivali'], ref: MUMBAI_MMR_PINCODES['400067'] },
  { keywords: ['malad'], ref: MUMBAI_MMR_PINCODES['400064'] },
  { keywords: ['goregaon'], ref: MUMBAI_MMR_PINCODES['400062'] },
  { keywords: ['jogeshwari'], ref: MUMBAI_MMR_PINCODES['400102'] },
  { keywords: ['andheri'], ref: MUMBAI_MMR_PINCODES['400058'] },
  { keywords: ['vile parle', 'parle'], ref: MUMBAI_MMR_PINCODES['400057'] },
  { keywords: ['juhu'], ref: MUMBAI_MMR_PINCODES['400049'] },
  { keywords: ['santacruz'], ref: MUMBAI_MMR_PINCODES['400054'] },
  { keywords: ['khar'], ref: MUMBAI_MMR_PINCODES['400052'] },
  { keywords: ['bandra', 'bkc'], ref: MUMBAI_MMR_PINCODES['400050'] },
  { keywords: ['kurla'], ref: MUMBAI_MMR_PINCODES['400070'] },
  { keywords: ['chembur'], ref: MUMBAI_MMR_PINCODES['400071'] },
  { keywords: ['powai'], ref: MUMBAI_MMR_PINCODES['400076'] },
  { keywords: ['ghatkopar'], ref: MUMBAI_MMR_PINCODES['400077'] },
  { keywords: ['vikhroli'], ref: MUMBAI_MMR_PINCODES['400079'] },
  { keywords: ['bhandup'], ref: MUMBAI_MMR_PINCODES['400078'] },
  { keywords: ['mulund'], ref: MUMBAI_MMR_PINCODES['400080'] },
  { keywords: ['mahim'], ref: MUMBAI_MMR_PINCODES['400016'] },
  { keywords: ['dadar'], ref: MUMBAI_MMR_PINCODES['400028'] },
  { keywords: ['sion'], ref: MUMBAI_MMR_PINCODES['400022'] },
  { keywords: ['matunga'], ref: MUMBAI_MMR_PINCODES['400019'] },
  { keywords: ['worli'], ref: MUMBAI_MMR_PINCODES['400018'] },
  { keywords: ['lower parel', 'parel'], ref: MUMBAI_MMR_PINCODES['400013'] },
  { keywords: ['byculla'], ref: MUMBAI_MMR_PINCODES['400027'] },
  { keywords: ['churchgate'], ref: MUMBAI_MMR_PINCODES['400020'] },
  { keywords: ['colaba', 'cuffe parade', 'nariman point'], ref: MUMBAI_MMR_PINCODES['400005'] },
  { keywords: ['fort', 'cst', 'csmt', 'marine lines'], ref: MUMBAI_MMR_PINCODES['400001'] },
  { keywords: ['mira road', 'mira bhayandar'], ref: MUMBAI_MMR_PINCODES['401107'] },
  { keywords: ['bhayandar', 'bhayander'], ref: MUMBAI_MMR_PINCODES['401105'] },
  { keywords: ['vasai'], ref: MUMBAI_MMR_PINCODES['401201'] },
  { keywords: ['nalasopara', 'nallasopara'], ref: MUMBAI_MMR_PINCODES['401209'] },
  { keywords: ['virar'], ref: MUMBAI_MMR_PINCODES['401303'] },
  { keywords: ['thane'], ref: MUMBAI_MMR_PINCODES['400601'] },
  { keywords: ['airoli'], ref: MUMBAI_MMR_PINCODES['400708'] },
  { keywords: ['vashi'], ref: MUMBAI_MMR_PINCODES['400703'] },
  { keywords: ['nerul'], ref: MUMBAI_MMR_PINCODES['400706'] },
  { keywords: ['kharghar'], ref: MUMBAI_MMR_PINCODES['410210'] },
  { keywords: ['panvel'], ref: MUMBAI_MMR_PINCODES['410206'] }
];

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineRoadKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  // Road factor 1.32 approximates real driving route in Mumbai
  return Math.max(0.8, +(straightKm * 1.32).toFixed(1));
}

export function resolveMumbaiLocation(customer) {
  const pincode = (customer?.pincode || '').trim();
  if (pincode && MUMBAI_MMR_PINCODES[pincode]) {
    const loc = MUMBAI_MMR_PINCODES[pincode];
    const distanceKm = haversineRoadKm(SHOP_ORIGIN.lat, SHOP_ORIGIN.lon, loc.lat, loc.lon);
    return { ...loc, pincode, distanceKm };
  }

  const combinedText = `${customer?.address || ''} ${customer?.city || ''}`.toLowerCase();
  for (const entry of AREA_NAME_FALLBACKS) {
    if (entry.keywords.some((kw) => combinedText.includes(kw))) {
      const distanceKm = haversineRoadKm(SHOP_ORIGIN.lat, SHOP_ORIGIN.lon, entry.ref.lat, entry.ref.lon);
      return { ...entry.ref, pincode, distanceKm };
    }
  }

  // Fallback for any 400xxx or 401xxx MMR pincode not listed individually
  if (/^400\d{3}$/.test(pincode)) {
    const num = parseInt(pincode.slice(3), 10);
    // Approximate Mumbai distance gradient (001=South Mumbai ~36km, 050=Bandra ~21km, 067=Kandivali ~4km, 092=Borivali ~1.5km)
    const approxKm = num >= 85 && num <= 104 ? 4 : num >= 50 && num <= 84 ? 19 : 33;
    return { area: `Mumbai (${pincode})`, pincode, distanceKm: approxKm };
  }
  if (/^401\d{3}$/.test(pincode)) {
    return { area: `MMR / Vasai-Thane (${pincode})`, pincode, distanceKm: 18 };
  }

  return null;
}

export function calculateLocalDistanceShipping(distanceKm, settings = {}) {
  const baseFee = Math.max(0, Number(settings.localBaseShippingFee ?? 30));
  const perKmFee = Math.max(0, Number(settings.localPerKmFee ?? 3));
  const maxCap = Math.max(0, Number(settings.localMaxShippingFee ?? 150));

  const extraKm = Math.max(0, distanceKm - 2);
  let rawFee = Math.round(baseFee + extraKm * perKmFee);
  if (maxCap > 0) {
    rawFee = Math.min(rawFee, maxCap);
  }
  return {
    fee: rawFee,
    baseFee,
    perKmFee,
    maxCap
  };
}
