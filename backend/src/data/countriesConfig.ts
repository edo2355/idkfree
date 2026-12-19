// countriesConfig.ts — catálogo de países OSM para ingest desde Render
// Auto-generado desde scripts/venue-ingest/countries.mjs

export interface CountryConfig {
  code: string;
  name: string;
  region: string;
  bbox: [number, number, number, number];
  grid: [number, number];
  pbf?: string;
}

export const COUNTRIES: CountryConfig[] = [
  {
    "code": "UY",
    "name": "Uruguay",
    "region": "americas",
    "bbox": [
      -58.5,
      -35,
      -53,
      -30
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "CR",
    "name": "Costa Rica",
    "region": "americas",
    "bbox": [
      -86,
      8,
      -82.5,
      11.5
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "PA",
    "name": "Panama",
    "region": "americas",
    "bbox": [
      -83.5,
      7,
      -77,
      9.8
    ],
    "grid": [
      3,
      1
    ]
  },
  {
    "code": "DO",
    "name": "Dominican Republic",
    "region": "americas",
    "bbox": [
      -72,
      17.5,
      -68.3,
      20
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "GT",
    "name": "Guatemala",
    "region": "americas",
    "bbox": [
      -92.5,
      13.7,
      -88.2,
      17.8
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "HN",
    "name": "Honduras",
    "region": "americas",
    "bbox": [
      -89.5,
      12.9,
      -83,
      16.5
    ],
    "grid": [
      3,
      2
    ]
  },
  {
    "code": "SV",
    "name": "El Salvador",
    "region": "americas",
    "bbox": [
      -90.2,
      13.1,
      -87.7,
      14.5
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "NI",
    "name": "Nicaragua",
    "region": "americas",
    "bbox": [
      -87.7,
      10.7,
      -83,
      15
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "BO",
    "name": "Bolivia",
    "region": "americas",
    "bbox": [
      -69.7,
      -23,
      -57.5,
      -9.6
    ],
    "grid": [
      4,
      4
    ]
  },
  {
    "code": "EC",
    "name": "Ecuador",
    "region": "americas",
    "bbox": [
      -81,
      -5,
      -75,
      1.5
    ],
    "grid": [
      3,
      3
    ]
  },
  {
    "code": "PY",
    "name": "Paraguay",
    "region": "americas",
    "bbox": [
      -62.7,
      -27.6,
      -54.2,
      -19.3
    ],
    "grid": [
      3,
      3
    ]
  },
  {
    "code": "VE",
    "name": "Venezuela",
    "region": "americas",
    "bbox": [
      -73.4,
      0.6,
      -59.8,
      12.2
    ],
    "grid": [
      4,
      4
    ]
  },
  {
    "code": "CL",
    "name": "Chile",
    "region": "americas",
    "bbox": [
      -75.6,
      -56,
      -66.4,
      -17.5
    ],
    "grid": [
      3,
      8
    ]
  },
  {
    "code": "PE",
    "name": "Peru",
    "region": "americas",
    "bbox": [
      -81.3,
      -18.4,
      -68.7,
      0
    ],
    "grid": [
      4,
      5
    ]
  },
  {
    "code": "CO",
    "name": "Colombia",
    "region": "americas",
    "bbox": [
      -79,
      -4.2,
      -66.9,
      12.5
    ],
    "grid": [
      4,
      4
    ]
  },
  {
    "code": "AR",
    "name": "Argentina",
    "region": "americas",
    "bbox": [
      -73.6,
      -55,
      -53.6,
      -21.8
    ],
    "grid": [
      4,
      5
    ],
    "pbf": "south-america/argentina"
  },
  {
    "code": "BR",
    "name": "Brazil",
    "region": "americas",
    "bbox": [
      -73.9,
      -33.7,
      -34.8,
      5.3
    ],
    "grid": [
      6,
      6
    ],
    "pbf": "south-america/brazil"
  },
  {
    "code": "MX",
    "name": "Mexico",
    "region": "americas",
    "bbox": [
      -117.1,
      14.5,
      -86.7,
      32.7
    ],
    "grid": [
      6,
      5
    ],
    "pbf": "north-america/mexico"
  },
  {
    "code": "CA",
    "name": "Canada",
    "region": "americas",
    "bbox": [
      -141,
      42,
      -52.6,
      83.1
    ],
    "grid": [
      6,
      5
    ],
    "pbf": "north-america/canada"
  },
  {
    "code": "US",
    "name": "United States",
    "region": "americas",
    "bbox": [
      -125,
      24,
      -66.9,
      49.4
    ],
    "grid": [
      10,
      6
    ],
    "pbf": "north-america/us"
  },
  {
    "code": "PR",
    "name": "Puerto Rico",
    "region": "americas",
    "bbox": [
      -67.5,
      17.9,
      -65.2,
      18.6
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "JM",
    "name": "Jamaica",
    "region": "americas",
    "bbox": [
      -78.5,
      17.7,
      -76.2,
      18.6
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "HT",
    "name": "Haiti",
    "region": "americas",
    "bbox": [
      -74.5,
      18,
      -71.6,
      20.1
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "TT",
    "name": "Trinidad and Tobago",
    "region": "americas",
    "bbox": [
      -62,
      10,
      -60.5,
      11.4
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "BS",
    "name": "Bahamas",
    "region": "americas",
    "bbox": [
      -79.5,
      23.5,
      -72.7,
      27
    ],
    "grid": [
      3,
      2
    ]
  },
  {
    "code": "BB",
    "name": "Barbados",
    "region": "americas",
    "bbox": [
      -59.7,
      13,
      -59.3,
      13.4
    ],
    "grid": [
      1,
      1
    ]
  },
  {
    "code": "BZ",
    "name": "Belize",
    "region": "americas",
    "bbox": [
      -89.2,
      15.9,
      -87.8,
      18.5
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "GY",
    "name": "Guyana",
    "region": "americas",
    "bbox": [
      -61.4,
      1.2,
      -56.5,
      8.6
    ],
    "grid": [
      3,
      3
    ]
  },
  {
    "code": "SR",
    "name": "Suriname",
    "region": "americas",
    "bbox": [
      -58.1,
      1.8,
      -53.9,
      6
    ],
    "grid": [
      2,
      3
    ]
  },
  {
    "code": "LU",
    "name": "Luxembourg",
    "region": "europe",
    "bbox": [
      5.7,
      49.4,
      6.5,
      50.2
    ],
    "grid": [
      1,
      1
    ]
  },
  {
    "code": "MT",
    "name": "Malta",
    "region": "europe",
    "bbox": [
      14.1,
      35.8,
      14.6,
      36.1
    ],
    "grid": [
      1,
      1
    ]
  },
  {
    "code": "CY",
    "name": "Cyprus",
    "region": "europe",
    "bbox": [
      32.2,
      34.5,
      34.6,
      35.7
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "IS",
    "name": "Iceland",
    "region": "europe",
    "bbox": [
      -24.6,
      63.3,
      -13.4,
      66.6
    ],
    "grid": [
      3,
      2
    ]
  },
  {
    "code": "EE",
    "name": "Estonia",
    "region": "europe",
    "bbox": [
      21.8,
      57.5,
      28.2,
      59.7
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "LV",
    "name": "Latvia",
    "region": "europe",
    "bbox": [
      20.9,
      55.6,
      28.2,
      58
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "LT",
    "name": "Lithuania",
    "region": "europe",
    "bbox": [
      20.9,
      53.9,
      26.9,
      56.5
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "SI",
    "name": "Slovenia",
    "region": "europe",
    "bbox": [
      13.3,
      45.4,
      16.6,
      46.9
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "HR",
    "name": "Croatia",
    "region": "europe",
    "bbox": [
      13.4,
      42.3,
      19.5,
      46.6
    ],
    "grid": [
      3,
      2
    ]
  },
  {
    "code": "BA",
    "name": "Bosnia and Herzegovina",
    "region": "europe",
    "bbox": [
      15.7,
      42.5,
      19.6,
      45.3
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "MK",
    "name": "North Macedonia",
    "region": "europe",
    "bbox": [
      20.4,
      40.8,
      23,
      42.4
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "AL",
    "name": "Albania",
    "region": "europe",
    "bbox": [
      19.3,
      39.6,
      21.1,
      42.7
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "ME",
    "name": "Montenegro",
    "region": "europe",
    "bbox": [
      18.4,
      41.8,
      20.4,
      43.6
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "MD",
    "name": "Moldova",
    "region": "europe",
    "bbox": [
      26.6,
      45.4,
      30.2,
      48.5
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "SK",
    "name": "Slovakia",
    "region": "europe",
    "bbox": [
      16.8,
      47.7,
      22.6,
      49.6
    ],
    "grid": [
      3,
      2
    ]
  },
  {
    "code": "PT",
    "name": "Portugal",
    "region": "europe",
    "bbox": [
      -9.5,
      36.9,
      -6.2,
      42.2
    ],
    "grid": [
      2,
      4
    ],
    "pbf": "europe/portugal"
  },
  {
    "code": "IE",
    "name": "Ireland",
    "region": "europe",
    "bbox": [
      -10.5,
      51.4,
      -5.9,
      55.4
    ],
    "grid": [
      2,
      2
    ],
    "pbf": "europe/ireland-and-northern-ireland"
  },
  {
    "code": "BE",
    "name": "Belgium",
    "region": "europe",
    "bbox": [
      2.5,
      49.5,
      6.4,
      51.5
    ],
    "grid": [
      3,
      2
    ],
    "pbf": "europe/belgium"
  },
  {
    "code": "NL",
    "name": "Netherlands",
    "region": "europe",
    "bbox": [
      3.3,
      50.7,
      7.2,
      53.6
    ],
    "grid": [
      3,
      2
    ],
    "pbf": "europe/netherlands"
  },
  {
    "code": "CH",
    "name": "Switzerland",
    "region": "europe",
    "bbox": [
      5.9,
      45.8,
      10.5,
      47.8
    ],
    "grid": [
      3,
      2
    ],
    "pbf": "europe/switzerland"
  },
  {
    "code": "AT",
    "name": "Austria",
    "region": "europe",
    "bbox": [
      9.5,
      46.3,
      17.2,
      49
    ],
    "grid": [
      4,
      2
    ],
    "pbf": "europe/austria"
  },
  {
    "code": "CZ",
    "name": "Czechia",
    "region": "europe",
    "bbox": [
      12.1,
      48.5,
      18.9,
      51.1
    ],
    "grid": [
      4,
      2
    ],
    "pbf": "europe/czech-republic"
  },
  {
    "code": "HU",
    "name": "Hungary",
    "region": "europe",
    "bbox": [
      16.1,
      45.7,
      22.9,
      48.6
    ],
    "grid": [
      3,
      2
    ],
    "pbf": "europe/hungary"
  },
  {
    "code": "RO",
    "name": "Romania",
    "region": "europe",
    "bbox": [
      20.2,
      43.6,
      29.7,
      48.3
    ],
    "grid": [
      4,
      3
    ],
    "pbf": "europe/romania"
  },
  {
    "code": "BG",
    "name": "Bulgaria",
    "region": "europe",
    "bbox": [
      22.3,
      41.2,
      28.6,
      44.2
    ],
    "grid": [
      3,
      2
    ],
    "pbf": "europe/bulgaria"
  },
  {
    "code": "RS",
    "name": "Serbia",
    "region": "europe",
    "bbox": [
      18.8,
      42.2,
      23,
      46.2
    ],
    "grid": [
      3,
      2
    ],
    "pbf": "europe/serbia"
  },
  {
    "code": "GR",
    "name": "Greece",
    "region": "europe",
    "bbox": [
      19.3,
      34.8,
      29.6,
      41.7
    ],
    "grid": [
      3,
      3
    ],
    "pbf": "europe/greece"
  },
  {
    "code": "DK",
    "name": "Denmark",
    "region": "europe",
    "bbox": [
      8,
      54.5,
      15.2,
      57.8
    ],
    "grid": [
      3,
      2
    ],
    "pbf": "europe/denmark"
  },
  {
    "code": "FI",
    "name": "Finland",
    "region": "europe",
    "bbox": [
      19.5,
      59.8,
      31.6,
      70.1
    ],
    "grid": [
      3,
      4
    ],
    "pbf": "europe/finland"
  },
  {
    "code": "NO",
    "name": "Norway",
    "region": "europe",
    "bbox": [
      4.5,
      57.9,
      31.1,
      71.2
    ],
    "grid": [
      4,
      4
    ],
    "pbf": "europe/norway"
  },
  {
    "code": "SE",
    "name": "Sweden",
    "region": "europe",
    "bbox": [
      11,
      55.3,
      24.2,
      69.1
    ],
    "grid": [
      3,
      4
    ],
    "pbf": "europe/sweden"
  },
  {
    "code": "PL",
    "name": "Poland",
    "region": "europe",
    "bbox": [
      14.1,
      49,
      24.2,
      54.9
    ],
    "grid": [
      5,
      3
    ],
    "pbf": "europe/poland"
  },
  {
    "code": "ES",
    "name": "Spain",
    "region": "europe",
    "bbox": [
      -9.5,
      35.9,
      3.4,
      43.8
    ],
    "grid": [
      5,
      4
    ],
    "pbf": "europe/spain"
  },
  {
    "code": "IT",
    "name": "Italy",
    "region": "europe",
    "bbox": [
      6.6,
      36.6,
      18.6,
      47.1
    ],
    "grid": [
      4,
      5
    ],
    "pbf": "europe/italy"
  },
  {
    "code": "DE",
    "name": "Germany",
    "region": "europe",
    "bbox": [
      5.9,
      47.3,
      15.1,
      55.1
    ],
    "grid": [
      5,
      4
    ],
    "pbf": "europe/germany"
  },
  {
    "code": "FR",
    "name": "France",
    "region": "europe",
    "bbox": [
      -5.2,
      41.3,
      9.6,
      51.1
    ],
    "grid": [
      5,
      4
    ],
    "pbf": "europe/france"
  },
  {
    "code": "GB",
    "name": "United Kingdom",
    "region": "europe",
    "bbox": [
      -8.7,
      49.9,
      2,
      61
    ],
    "grid": [
      4,
      5
    ],
    "pbf": "europe/great-britain"
  },
  {
    "code": "TR",
    "name": "Turkey",
    "region": "europe",
    "bbox": [
      26,
      36,
      45,
      42.1
    ],
    "grid": [
      5,
      3
    ],
    "pbf": "europe/turkey"
  },
  {
    "code": "LB",
    "name": "Lebanon",
    "region": "asia",
    "bbox": [
      35.1,
      33,
      36.6,
      34.7
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "JO",
    "name": "Jordan",
    "region": "asia",
    "bbox": [
      35,
      29.2,
      39.3,
      33.4
    ],
    "grid": [
      3,
      3
    ]
  },
  {
    "code": "IL",
    "name": "Israel",
    "region": "asia",
    "bbox": [
      34.2,
      29.5,
      35.9,
      33.4
    ],
    "grid": [
      2,
      3
    ]
  },
  {
    "code": "KW",
    "name": "Kuwait",
    "region": "asia",
    "bbox": [
      46.5,
      28.5,
      48.4,
      30.1
    ],
    "grid": [
      2,
      2
    ]
  },
  {
    "code": "BH",
    "name": "Bahrain",
    "region": "asia",
    "bbox": [
      50.3,
      25.8,
      50.8,
      26.3
    ],
    "grid": [
      1,
      1
    ]
  },
  {
    "code": "QA",
    "name": "Qatar",
    "region": "asia",
    "bbox": [
      50.7,
      24.5,
      51.7,
      26.2
    ],
    "grid": [
      1,
      2
    ]
  },
  {
    "code": "AE",
    "name": "United Arab Emirates",
    "region": "asia",
    "bbox": [
      51.5,
      22.6,
      56.4,
      26.1
    ],
    "grid": [
      3,
      2
    ]
  },
  {
    "code": "SG",
    "name": "Singapore",
    "region": "asia",
    "bbox": [
      103.6,
      1.2,
      104,
      1.5
    ],
    "grid": [
      1,
      1
    ]
  },
  {
    "code": "HK",
    "name": "Hong Kong",
    "region": "asia",
    "bbox": [
      113.8,
      22.1,
      114.5,
      22.6
    ],
    "grid": [
      1,
      1
    ]
  },
  {
    "code": "MO",
    "name": "Macao",
    "region": "asia",
    "bbox": [
      113.5,
      22.1,
      113.6,
      22.2
    ],
    "grid": [
      1,
      1
    ]
  },
  {
    "code": "BN",
    "name": "Brunei",
    "region": "asia",
    "bbox": [
      114,
      4,
      115.4,
      5.1
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "LK",
    "name": "Sri Lanka",
    "region": "asia",
    "bbox": [
      79.6,
      5.9,
      81.9,
      9.8
    ],
    "grid": [
      2,
      3
    ]
  },
  {
    "code": "NP",
    "name": "Nepal",
    "region": "asia",
    "bbox": [
      80,
      26.3,
      88.2,
      30.5
    ],
    "grid": [
      4,
      2
    ]
  },
  {
    "code": "BD",
    "name": "Bangladesh",
    "region": "asia",
    "bbox": [
      88,
      20.7,
      92.7,
      26.6
    ],
    "grid": [
      3,
      3
    ],
    "pbf": "asia/bangladesh"
  },
  {
    "code": "PK",
    "name": "Pakistan",
    "region": "asia",
    "bbox": [
      60.9,
      23.6,
      77.8,
      37.1
    ],
    "grid": [
      5,
      4
    ],
    "pbf": "asia/pakistan"
  },
  {
    "code": "MY",
    "name": "Malaysia",
    "region": "asia",
    "bbox": [
      99.6,
      0.9,
      119.3,
      7.4
    ],
    "grid": [
      4,
      3
    ],
    "pbf": "asia/malaysia-singapore-brunei"
  },
  {
    "code": "PH",
    "name": "Philippines",
    "region": "asia",
    "bbox": [
      116.9,
      4.6,
      126.6,
      21.1
    ],
    "grid": [
      4,
      4
    ],
    "pbf": "asia/philippines"
  },
  {
    "code": "VN",
    "name": "Vietnam",
    "region": "asia",
    "bbox": [
      102.1,
      8.2,
      109.5,
      23.4
    ],
    "grid": [
      3,
      5
    ],
    "pbf": "asia/vietnam"
  },
  {
    "code": "TH",
    "name": "Thailand",
    "region": "asia",
    "bbox": [
      97.3,
      5.6,
      105.6,
      20.5
    ],
    "grid": [
      3,
      5
    ],
    "pbf": "asia/thailand"
  },
  {
    "code": "KR",
    "name": "South Korea",
    "region": "asia",
    "bbox": [
      124.6,
      33.1,
      130,
      38.6
    ],
    "grid": [
      3,
      3
    ],
    "pbf": "asia/south-korea"
  },
  {
    "code": "TW",
    "name": "Taiwan",
    "region": "asia",
    "bbox": [
      119.3,
      21.9,
      122,
      25.3
    ],
    "grid": [
      2,
      3
    ],
    "pbf": "asia/taiwan"
  },
  {
    "code": "IR",
    "name": "Iran",
    "region": "asia",
    "bbox": [
      44,
      25,
      63.3,
      39.8
    ],
    "grid": [
      5,
      4
    ],
    "pbf": "asia/iran"
  },
  {
    "code": "SA",
    "name": "Saudi Arabia",
    "region": "asia",
    "bbox": [
      34.5,
      16.3,
      55.7,
      32.2
    ],
    "grid": [
      5,
      4
    ],
    "pbf": "asia/gcc-states"
  },
  {
    "code": "ID",
    "name": "Indonesia",
    "region": "asia",
    "bbox": [
      95,
      -11,
      141,
      6.1
    ],
    "grid": [
      8,
      4
    ],
    "pbf": "asia/indonesia"
  },
  {
    "code": "JP",
    "name": "Japan",
    "region": "asia",
    "bbox": [
      122.9,
      24,
      146,
      45.6
    ],
    "grid": [
      4,
      5
    ],
    "pbf": "asia/japan"
  },
  {
    "code": "IN",
    "name": "India",
    "region": "asia",
    "bbox": [
      68.1,
      6.7,
      97.4,
      35.5
    ],
    "grid": [
      6,
      6
    ],
    "pbf": "asia/india"
  },
  {
    "code": "TN",
    "name": "Tunisia",
    "region": "africa",
    "bbox": [
      7.5,
      30.2,
      11.6,
      37.4
    ],
    "grid": [
      2,
      3
    ]
  },
  {
    "code": "MA",
    "name": "Morocco",
    "region": "africa",
    "bbox": [
      -17.1,
      27.7,
      -1,
      35.9
    ],
    "grid": [
      4,
      3
    ],
    "pbf": "africa/morocco"
  },
  {
    "code": "DZ",
    "name": "Algeria",
    "region": "africa",
    "bbox": [
      -8.7,
      19,
      12,
      37.1
    ],
    "grid": [
      5,
      4
    ],
    "pbf": "africa/algeria"
  },
  {
    "code": "EG",
    "name": "Egypt",
    "region": "africa",
    "bbox": [
      24.7,
      22,
      36.9,
      31.7
    ],
    "grid": [
      3,
      3
    ],
    "pbf": "africa/egypt"
  },
  {
    "code": "ZA",
    "name": "South Africa",
    "region": "africa",
    "bbox": [
      16.4,
      -34.8,
      32.9,
      -22.1
    ],
    "grid": [
      4,
      4
    ],
    "pbf": "africa/south-africa-and-lesotho"
  },
  {
    "code": "NG",
    "name": "Nigeria",
    "region": "africa",
    "bbox": [
      2.7,
      4.2,
      14.7,
      13.9
    ],
    "grid": [
      4,
      3
    ],
    "pbf": "africa/nigeria"
  },
  {
    "code": "KE",
    "name": "Kenya",
    "region": "africa",
    "bbox": [
      33.9,
      -4.7,
      41.9,
      5
    ],
    "grid": [
      3,
      3
    ],
    "pbf": "africa/kenya"
  },
  {
    "code": "GH",
    "name": "Ghana",
    "region": "africa",
    "bbox": [
      -3.3,
      4.7,
      1.2,
      11.2
    ],
    "grid": [
      2,
      3
    ]
  },
  {
    "code": "ET",
    "name": "Ethiopia",
    "region": "africa",
    "bbox": [
      32.9,
      3.4,
      48,
      14.9
    ],
    "grid": [
      4,
      3
    ]
  },
  {
    "code": "SN",
    "name": "Senegal",
    "region": "africa",
    "bbox": [
      -17.5,
      12.3,
      -11.4,
      16.7
    ],
    "grid": [
      3,
      2
    ]
  },
  {
    "code": "CI",
    "name": "Ivory Coast",
    "region": "africa",
    "bbox": [
      -8.6,
      4.4,
      -2.5,
      10.7
    ],
    "grid": [
      3,
      3
    ]
  },
  {
    "code": "CM",
    "name": "Cameroon",
    "region": "africa",
    "bbox": [
      8.5,
      1.7,
      16.2,
      13.1
    ],
    "grid": [
      3,
      4
    ]
  },
  {
    "code": "AO",
    "name": "Angola",
    "region": "africa",
    "bbox": [
      11.7,
      -18,
      24.1,
      -4.4
    ],
    "grid": [
      4,
      4
    ]
  },
  {
    "code": "MZ",
    "name": "Mozambique",
    "region": "africa",
    "bbox": [
      30.2,
      -26.9,
      40.8,
      -10.5
    ],
    "grid": [
      4,
      4
    ]
  },
  {
    "code": "TZ",
    "name": "Tanzania",
    "region": "africa",
    "bbox": [
      29.3,
      -11.7,
      40.4,
      -1
    ],
    "grid": [
      4,
      3
    ]
  },
  {
    "code": "UG",
    "name": "Uganda",
    "region": "africa",
    "bbox": [
      29.6,
      -1.5,
      35,
      4.2
    ],
    "grid": [
      3,
      3
    ]
  },
  {
    "code": "FJ",
    "name": "Fiji",
    "region": "oceania",
    "bbox": [
      177,
      -19,
      180,
      -16
    ],
    "grid": [
      2,
      1
    ]
  },
  {
    "code": "PG",
    "name": "Papua New Guinea",
    "region": "oceania",
    "bbox": [
      140.8,
      -10.7,
      156,
      -1.3
    ],
    "grid": [
      3,
      3
    ]
  },
  {
    "code": "NZ",
    "name": "New Zealand",
    "region": "oceania",
    "bbox": [
      166.5,
      -47.3,
      178.6,
      -34.4
    ],
    "grid": [
      2,
      4
    ],
    "pbf": "australia-oceania/new-zealand"
  },
  {
    "code": "AU",
    "name": "Australia",
    "region": "oceania",
    "bbox": [
      113.2,
      -43.7,
      153.6,
      -10.7
    ],
    "grid": [
      5,
      5
    ],
    "pbf": "australia-oceania/australia"
  }
];

export function findCountry(code: string): CountryConfig | undefined {
  return COUNTRIES.find((c) => c.code.toUpperCase() === code.toUpperCase());
}

export function splitBbox(
  bbox: [number, number, number, number],
  grid: [number, number]
): Array<[number, number, number, number]> {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const [cols, rows] = grid;
  const lonStep = (maxLon - minLon) / cols;
  const latStep = (maxLat - minLat) / rows;
  const boxes: Array<[number, number, number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      boxes.push([
        +(minLon + c * lonStep).toFixed(4),
        +(minLat + r * latStep).toFixed(4),
        +(minLon + (c + 1) * lonStep).toFixed(4),
        +(minLat + (r + 1) * latStep).toFixed(4),
      ]);
    }
  }
  return boxes;
}
