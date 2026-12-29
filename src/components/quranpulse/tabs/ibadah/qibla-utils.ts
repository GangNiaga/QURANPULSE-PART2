// ─── Malaysian JAKIM Zone Coordinates & Qibla / MYT Date Utilities ───
// Includes all canonical Malaysian JAKIM zones + Selangor 9-zone & Sarawak 12-zone 2027 readiness.

export const MAKKAH_COORDS = {
  lat: 21.422487,
  lon: 39.826206,
} as const

export interface GeoCoords {
  lat: number
  lon: number
  label: string
}

const DEG_TO_RAD = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI

/**
 * Compute initial great-circle bearing (forward azimuth) in degrees [0, 360)
 * from (lat, lon) toward the Kaabah in Makkah (21.422487, 39.826206).
 */
export function calculateQiblaBearing(lat: number, lon: number): number {
  const phi1 = lat * DEG_TO_RAD
  const phi2 = MAKKAH_COORDS.lat * DEG_TO_RAD
  const deltaLambda = (MAKKAH_COORDS.lon - lon) * DEG_TO_RAD

  const y = Math.sin(deltaLambda)
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda)
  const theta = Math.atan2(y, x) * RAD_TO_DEG
  const normalized = (theta + 360) % 360
  return Math.round(normalized * 10) / 10
}

/**
 * Format a Date as YYYY-MM-DD in Asia/Kuala_Lumpur timezone (avoids UTC off-by-one 00:00–08:00 MYT).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(date)
}

/**
 * Approximate city-center coordinates for Malaysian JAKIM prayer zones
 * (including Selangor expanded districts & Sarawak divisions).
 */
export const JAKIM_ZONE_COORDS: Record<string, GeoCoords> = {
  // Wilayah Persekutuan
  WPKL01: { lat: 3.139, lon: 101.6869, label: 'Kuala Lumpur' },
  WLY01: { lat: 3.139, lon: 101.6869, label: 'Kuala Lumpur & Putrajaya' },
  WPS01: { lat: 2.9264, lon: 101.6964, label: 'Putrajaya' },
  WPL01: { lat: 5.2831, lon: 115.2308, label: 'Labuan' },
  WLY02: { lat: 5.2831, lon: 115.2308, label: 'Labuan' },

  // Johor
  JHR01: { lat: 1.4927, lon: 103.7414, label: 'Johor Bahru, Kota Tinggi, Mersing' },
  JHR02: { lat: 2.0301, lon: 103.3185, label: 'Kluang & Pontian' },
  JHR03: { lat: 1.8548, lon: 102.9325, label: 'Batu Pahat, Muar, Segamat' },
  JHR04: { lat: 2.4312, lon: 103.8405, label: 'Mersing & Pulau Aur' },

  // Kedah
  KDH01: { lat: 6.1248, lon: 100.3678, label: 'Kota Setar, Kubang Pasu, Pokok Sena' },
  KDH02: { lat: 5.647, lon: 100.4877, label: 'Kuala Muda, Yan, Pendang' },
  KDH03: { lat: 6.2547, lon: 100.6085, label: 'Padang Terap & Sik' },
  KDH04: { lat: 5.6761, lon: 100.9178, label: 'Baling' },
  KDH05: { lat: 6.3265, lon: 100.422, label: 'Kubang Pasu & Bandar Baharu' },
  KDH06: { lat: 5.9937, lon: 100.4774, label: 'Pendang & Langkawi' },
  KDH07: { lat: 5.8172, lon: 100.7426, label: 'Sik & Gunung Jerai' },

  // Kelantan
  KTN01: { lat: 6.1254, lon: 102.2381, label: 'Kota Bharu, Bachok, Pasir Puteh' },
  KTN02: { lat: 5.7679, lon: 102.2154, label: 'Machang, Gua Musang, Jeli' },

  // Melaka
  MLK01: { lat: 2.1896, lon: 102.2501, label: 'Seluruh Negeri Melaka' },

  // Negeri Sembilan
  NSN01: { lat: 2.7297, lon: 101.9381, label: 'Seremban, Port Dickson, Rembau' },
  NSN02: { lat: 2.8021, lon: 102.4114, label: 'Jempol, Tampin, Jelebu' },

  // Pahang
  PHS01: { lat: 3.8077, lon: 103.326, label: 'Kuantan, Pekan, Rompin' },
  PHG02: { lat: 3.8077, lon: 103.326, label: 'Kuantan, Pekan, Muadzam Shah' },
  PHS02: { lat: 3.936, lon: 102.3626, label: 'Jerantut, Temerloh, Maran' },
  PHG03: { lat: 3.4506, lon: 102.4176, label: 'Temerloh, Bera, Jerantut' },
  PHG04: { lat: 3.5244, lon: 101.9086, label: 'Bentong, Lipis, Raub' },

  // Pulau Pinang
  PNG01: { lat: 5.4141, lon: 100.3288, label: 'Seluruh Negeri Pulau Pinang' },

  // Perak
  PRK01: { lat: 4.5975, lon: 101.0901, label: 'Ipoh, Batu Gajah, Kampar' },
  PRK02: { lat: 4.85, lon: 100.7333, label: 'Taiping, Kuala Kangsar, Sungai Siput' },
  PRK03: { lat: 4.477, lon: 100.9114, label: 'Parit & Lenggong' },
  PRK04: { lat: 4.0224, lon: 101.0213, label: 'Teluk Intan & Bagan Datuk' },
  PRK05: { lat: 3.8286, lon: 101.402, label: 'Slim River & Tanjung Malim' },
  PRK06: { lat: 4.7767, lon: 100.9424, label: 'Kuala Kangsar & Selama' },
  PRK07: { lat: 4.2332, lon: 100.6298, label: 'Lumut, Sitiawan, Pulau Pangkor' },

  // Perlis
  PLS01: { lat: 6.4414, lon: 100.1986, label: 'Kangar, Arau, Padang Besar' },

  // Selangor (9-district readiness)
  SGR01: { lat: 3.2535, lon: 101.6533, label: 'Gombak, Petaling, Sepang, Hulu Langat' },
  SGR02: { lat: 3.5625, lon: 101.659, label: 'Kuala Selangor, Sabak Bernam, Hulu Selangor' },
  SGR03: { lat: 3.0738, lon: 101.5183, label: 'Klang, Shah Alam, Kuala Langat' },
  SGR04: { lat: 2.8153, lon: 101.744, label: 'Sepang & Kajang' },
  SGR05: { lat: 3.7695, lon: 100.9882, label: 'Sabak Bernam' },
  SGR06: { lat: 3.3372, lon: 101.246, label: 'Kuala Selangor' },
  SGR07: { lat: 3.1128, lon: 101.8159, label: 'Hulu Langat' },
  SGR08: { lat: 2.8136, lon: 101.5018, label: 'Kuala Langat' },
  SGR09: { lat: 3.0449, lon: 101.4456, label: 'Klang' },

  // Terengganu
  TRG01: { lat: 5.3296, lon: 103.137, label: 'Kuala Terengganu, Marang, Kuala Nerus' },
  TRG02: { lat: 4.2329, lon: 103.4214, label: 'Kemaman & Dungun' },
  TRG03: { lat: 5.7524, lon: 102.5567, label: 'Besut & Setiu' },
  TRG04: { lat: 5.0725, lon: 103.0124, label: 'Hulu Terengganu' },

  // Sabah
  SBH01: { lat: 5.9804, lon: 116.0735, label: 'Kota Kinabalu, Ranau, Tuaran' },
  SBH02: { lat: 5.8402, lon: 118.1179, label: 'Sandakan, Beluran, Kinabatangan' },
  SBH03: { lat: 5.0226, lon: 118.3289, label: 'Lahad Datu, Kunak, Silabukan' },
  SBH04: { lat: 6.8873, lon: 116.8236, label: 'Kudat, Kota Marudu, Pitas' },
  SBH05: { lat: 4.2446, lon: 117.8912, label: 'Tawau & Kalabakan' },
  SBH06: { lat: 5.3378, lon: 116.1602, label: 'Keningau, Tambunan, Tenom' },
  SBH07: { lat: 4.4818, lon: 118.6112, label: 'Semporna' },

  // Sarawak (12-division readiness)
  SWK01: { lat: 1.5533, lon: 110.3592, label: 'Kuching, Bau, Lundu' },
  SWK02: { lat: 1.2376, lon: 111.4621, label: 'Sri Aman & Lubok Antu' },
  SWK03: { lat: 2.2873, lon: 111.8305, label: 'Sibu, Kanowit, Selangau' },
  SWK04: { lat: 4.3995, lon: 113.9914, label: 'Miri, Niah, Marudi' },
  SWK05: { lat: 3.1667, lon: 113.0333, label: 'Bintulu, Tatau, Sebauh' },
  SWK06: { lat: 4.7501, lon: 115.0085, label: 'Limbang & Lawas' },
  SWK07: { lat: 2.0167, lon: 112.9333, label: 'Kapit, Song, Belaga' },
  SWK08: { lat: 2.1262, lon: 111.5228, label: 'Sarikei, Bintangor, Julau' },
  SWK09: { lat: 1.4114, lon: 111.5271, label: 'Betong, Saratok, Kabong' },
  SWK10: { lat: 1.4609, lon: 110.4981, label: 'Samarahan, Asajaya, Simunjan' },
  SWK11: { lat: 1.1684, lon: 110.5673, label: 'Serian & Tebedu' },
  SWK12: { lat: 2.8986, lon: 112.0914, label: 'Mukah, Dalat, Matu' },
}

export function getZoneCoordinates(zoneCode: string): GeoCoords {
  const normalized = (zoneCode || '').trim().toUpperCase()
  return JAKIM_ZONE_COORDS[normalized] || JAKIM_ZONE_COORDS.WPKL01
}
