// Countries and capitals used by the game.
// lat/lon = real position of the capital (used to draw it on the map).
// continents = in which game sets the country appears. Transcontinental
// countries appear in both Europe and Asia.

export type Continent = "europe" | "asia";

export interface Country {
  country: string;
  capital: string;
  lat: number;
  lon: number;
  region: string;
  continents: Continent[];
  /** Optional on-screen nudge (px) for capitals that sit on top of another one (e.g. Vatican/Rome). */
  offset?: [number, number];
}

const E: Continent[] = ["europe"];
const A: Continent[] = ["asia"];
const EA: Continent[] = ["europe", "asia"];

export const COUNTRIES: Country[] = [
  // ───────── Europe ─────────
  { country: "Albania", capital: "Tirana", lat: 41.33, lon: 19.82, region: "Balkans", continents: E },
  { country: "Andorra", capital: "Andorra la Vella", lat: 42.51, lon: 1.52, region: "Western Europe", continents: E },
  { country: "Armenia", capital: "Yerevan", lat: 40.18, lon: 44.51, region: "Caucasus", continents: EA },
  { country: "Austria", capital: "Vienna", lat: 48.21, lon: 16.37, region: "Central Europe", continents: E },
  { country: "Azerbaijan", capital: "Baku", lat: 40.41, lon: 49.87, region: "Caucasus", continents: EA },
  { country: "Belarus", capital: "Minsk", lat: 53.9, lon: 27.57, region: "Eastern Europe", continents: E },
  { country: "Belgium", capital: "Brussels", lat: 50.85, lon: 4.35, region: "Western Europe", continents: E },
  { country: "Bosnia and Herzegovina", capital: "Sarajevo", lat: 43.86, lon: 18.41, region: "Balkans", continents: E },
  { country: "Bulgaria", capital: "Sofia", lat: 42.7, lon: 23.32, region: "Balkans", continents: E },
  { country: "Croatia", capital: "Zagreb", lat: 45.81, lon: 15.98, region: "Balkans", continents: E },
  { country: "Cyprus", capital: "Nicosia", lat: 35.17, lon: 33.36, region: "Mediterranean", continents: EA },
  { country: "Czechia", capital: "Prague", lat: 50.08, lon: 14.44, region: "Central Europe", continents: E },
  { country: "Denmark", capital: "Copenhagen", lat: 55.68, lon: 12.57, region: "Northern Europe", continents: E },
  { country: "Estonia", capital: "Tallinn", lat: 59.44, lon: 24.75, region: "Baltic States", continents: E },
  { country: "Finland", capital: "Helsinki", lat: 60.17, lon: 24.94, region: "Northern Europe", continents: E },
  { country: "France", capital: "Paris", lat: 48.86, lon: 2.35, region: "Western Europe", continents: E },
  { country: "Georgia", capital: "Tbilisi", lat: 41.72, lon: 44.79, region: "Caucasus", continents: EA },
  { country: "Germany", capital: "Berlin", lat: 52.52, lon: 13.4, region: "Central Europe", continents: E },
  { country: "Greece", capital: "Athens", lat: 37.98, lon: 23.73, region: "Southern Europe", continents: E },
  { country: "Hungary", capital: "Budapest", lat: 47.5, lon: 19.04, region: "Central Europe", continents: E },
  { country: "Iceland", capital: "Reykjavik", lat: 64.15, lon: -21.94, region: "Northern Europe", continents: E },
  { country: "Ireland", capital: "Dublin", lat: 53.35, lon: -6.26, region: "Western Europe", continents: E },
  { country: "Italy", capital: "Rome", lat: 41.9, lon: 12.5, region: "Southern Europe", continents: E },
  { country: "Kosovo", capital: "Pristina", lat: 42.66, lon: 21.17, region: "Balkans", continents: E },
  { country: "Latvia", capital: "Riga", lat: 56.95, lon: 24.11, region: "Baltic States", continents: E },
  { country: "Liechtenstein", capital: "Vaduz", lat: 47.14, lon: 9.52, region: "Central Europe", continents: E },
  { country: "Lithuania", capital: "Vilnius", lat: 54.69, lon: 25.28, region: "Baltic States", continents: E },
  { country: "Luxembourg", capital: "Luxembourg", lat: 49.61, lon: 6.13, region: "Western Europe", continents: E },
  { country: "Malta", capital: "Valletta", lat: 35.9, lon: 14.51, region: "Mediterranean", continents: E },
  { country: "Moldova", capital: "Chisinau", lat: 47.01, lon: 28.86, region: "Eastern Europe", continents: E },
  { country: "Monaco", capital: "Monaco", lat: 43.73, lon: 7.42, region: "Western Europe", continents: E },
  { country: "Montenegro", capital: "Podgorica", lat: 42.44, lon: 19.26, region: "Balkans", continents: E },
  { country: "Netherlands", capital: "Amsterdam", lat: 52.37, lon: 4.9, region: "Western Europe", continents: E },
  { country: "North Macedonia", capital: "Skopje", lat: 42.0, lon: 21.43, region: "Balkans", continents: E },
  { country: "Norway", capital: "Oslo", lat: 59.91, lon: 10.75, region: "Northern Europe", continents: E },
  { country: "Poland", capital: "Warsaw", lat: 52.23, lon: 21.01, region: "Central Europe", continents: E },
  { country: "Portugal", capital: "Lisbon", lat: 38.72, lon: -9.14, region: "Southern Europe", continents: E },
  { country: "Romania", capital: "Bucharest", lat: 44.43, lon: 26.1, region: "Eastern Europe", continents: E },
  { country: "Russia", capital: "Moscow", lat: 55.76, lon: 37.62, region: "Eastern Europe", continents: EA },
  { country: "San Marino", capital: "San Marino", lat: 43.94, lon: 12.45, region: "Southern Europe", continents: E },
  { country: "Serbia", capital: "Belgrade", lat: 44.79, lon: 20.45, region: "Balkans", continents: E },
  { country: "Slovakia", capital: "Bratislava", lat: 48.15, lon: 17.11, region: "Central Europe", continents: E },
  { country: "Slovenia", capital: "Ljubljana", lat: 46.06, lon: 14.51, region: "Central Europe", continents: E },
  { country: "Spain", capital: "Madrid", lat: 40.42, lon: -3.7, region: "Southern Europe", continents: E },
  { country: "Sweden", capital: "Stockholm", lat: 59.33, lon: 18.07, region: "Northern Europe", continents: E },
  { country: "Switzerland", capital: "Bern", lat: 46.95, lon: 7.45, region: "Central Europe", continents: E },
  { country: "Turkey", capital: "Ankara", lat: 39.93, lon: 32.86, region: "Southeastern Europe", continents: EA },
  { country: "Ukraine", capital: "Kyiv", lat: 50.45, lon: 30.52, region: "Eastern Europe", continents: E },
  { country: "United Kingdom", capital: "London", lat: 51.51, lon: -0.13, region: "Western Europe", continents: E },
  { country: "Vatican City", capital: "Vatican City", lat: 41.9, lon: 12.45, region: "Southern Europe", continents: E, offset: [-14, 13] },

  // ───────── Asia ─────────
  { country: "Afghanistan", capital: "Kabul", lat: 34.53, lon: 69.17, region: "Central Asia", continents: A },
  { country: "Bahrain", capital: "Manama", lat: 26.23, lon: 50.59, region: "Middle East", continents: A },
  { country: "Bangladesh", capital: "Dhaka", lat: 23.81, lon: 90.41, region: "South Asia", continents: A },
  { country: "Bhutan", capital: "Thimphu", lat: 27.47, lon: 89.64, region: "South Asia", continents: A },
  { country: "Brunei", capital: "Bandar Seri Begawan", lat: 4.9, lon: 114.94, region: "Southeast Asia", continents: A },
  { country: "Cambodia", capital: "Phnom Penh", lat: 11.56, lon: 104.92, region: "Southeast Asia", continents: A },
  { country: "China", capital: "Beijing", lat: 39.9, lon: 116.41, region: "East Asia", continents: A },
  { country: "India", capital: "New Delhi", lat: 28.61, lon: 77.21, region: "South Asia", continents: A },
  { country: "Indonesia", capital: "Jakarta", lat: -6.21, lon: 106.85, region: "Southeast Asia", continents: A },
  { country: "Iran", capital: "Tehran", lat: 35.69, lon: 51.39, region: "Middle East", continents: A },
  { country: "Iraq", capital: "Baghdad", lat: 33.31, lon: 44.36, region: "Middle East", continents: A },
  { country: "Israel", capital: "Jerusalem", lat: 31.77, lon: 35.21, region: "Middle East", continents: A },
  { country: "Japan", capital: "Tokyo", lat: 35.68, lon: 139.69, region: "East Asia", continents: A },
  { country: "Jordan", capital: "Amman", lat: 31.95, lon: 35.93, region: "Middle East", continents: A },
  { country: "Kazakhstan", capital: "Astana", lat: 51.17, lon: 71.45, region: "Central Asia", continents: A },
  { country: "Kuwait", capital: "Kuwait City", lat: 29.38, lon: 47.99, region: "Middle East", continents: A },
  { country: "Kyrgyzstan", capital: "Bishkek", lat: 42.87, lon: 74.59, region: "Central Asia", continents: A },
  { country: "Laos", capital: "Vientiane", lat: 17.98, lon: 102.63, region: "Southeast Asia", continents: A },
  { country: "Lebanon", capital: "Beirut", lat: 33.89, lon: 35.5, region: "Middle East", continents: A },
  { country: "Malaysia", capital: "Kuala Lumpur", lat: 3.14, lon: 101.69, region: "Southeast Asia", continents: A },
  { country: "Maldives", capital: "Malé", lat: 4.18, lon: 73.51, region: "South Asia", continents: A },
  { country: "Mongolia", capital: "Ulaanbaatar", lat: 47.89, lon: 106.91, region: "East Asia", continents: A },
  { country: "Myanmar", capital: "Naypyidaw", lat: 19.76, lon: 96.08, region: "Southeast Asia", continents: A },
  { country: "Nepal", capital: "Kathmandu", lat: 27.72, lon: 85.32, region: "South Asia", continents: A },
  { country: "North Korea", capital: "Pyongyang", lat: 39.04, lon: 125.76, region: "East Asia", continents: A },
  { country: "Oman", capital: "Muscat", lat: 23.59, lon: 58.41, region: "Middle East", continents: A },
  { country: "Pakistan", capital: "Islamabad", lat: 33.68, lon: 73.05, region: "South Asia", continents: A },
  { country: "Philippines", capital: "Manila", lat: 14.6, lon: 120.98, region: "Southeast Asia", continents: A },
  { country: "Qatar", capital: "Doha", lat: 25.29, lon: 51.53, region: "Middle East", continents: A },
  { country: "Saudi Arabia", capital: "Riyadh", lat: 24.71, lon: 46.68, region: "Middle East", continents: A },
  { country: "Singapore", capital: "Singapore", lat: 1.35, lon: 103.82, region: "Southeast Asia", continents: A },
  { country: "South Korea", capital: "Seoul", lat: 37.57, lon: 126.98, region: "East Asia", continents: A },
  { country: "Sri Lanka", capital: "Sri Jayawardenepura Kotte", lat: 6.89, lon: 79.92, region: "South Asia", continents: A },
  { country: "Syria", capital: "Damascus", lat: 33.51, lon: 36.29, region: "Middle East", continents: A },
  { country: "Tajikistan", capital: "Dushanbe", lat: 38.56, lon: 68.77, region: "Central Asia", continents: A },
  { country: "Thailand", capital: "Bangkok", lat: 13.76, lon: 100.5, region: "Southeast Asia", continents: A },
  { country: "Timor-Leste", capital: "Dili", lat: -8.56, lon: 125.57, region: "Southeast Asia", continents: A },
  { country: "Turkmenistan", capital: "Ashgabat", lat: 37.96, lon: 58.33, region: "Central Asia", continents: A },
  { country: "United Arab Emirates", capital: "Abu Dhabi", lat: 24.45, lon: 54.38, region: "Middle East", continents: A },
  { country: "Uzbekistan", capital: "Tashkent", lat: 41.3, lon: 69.24, region: "Central Asia", continents: A },
  { country: "Vietnam", capital: "Hanoi", lat: 21.03, lon: 105.85, region: "Southeast Asia", continents: A },
  { country: "Yemen", capital: "Sana'a", lat: 15.37, lon: 44.19, region: "Middle East", continents: A },
];

export type ContinentChoice = Continent | "both";

export const CONTINENTS: { id: ContinentChoice; label: string; emoji: string; title: string }[] = [
  { id: "europe", label: "Europe", emoji: "🇪🇺", title: "Europe" },
  { id: "asia", label: "Asia", emoji: "🌏", title: "Asia" },
  { id: "both", label: "Both", emoji: "🌍", title: "Europe & Asia" },
];

export function countriesFor(choice: ContinentChoice): Country[] {
  if (choice === "both") return COUNTRIES;
  return COUNTRIES.filter(c => c.continents.includes(choice));
}
