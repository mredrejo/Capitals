// España: comunidades autónomas (y ciudades autónomas), sus capitales y sus provincias.
// `atlas` = nombre exacto en src/data/spain.json (es-atlas) cuando es distinto.

export interface Comunidad {
  name: string;
  /** Capital(es) tal y como se muestran. Canarias tiene capitalidad compartida. */
  capitals: string[];
  /** Coordenadas [lon, lat] de cada capital, en el mismo orden. */
  points: [number, number][];
  atlas: string;
  provinces: string[];
  note?: string;
  /** Artículo que lleva delante: la Región de Murcia, el País Vasco, las Islas Baleares. */
  art?: "la" | "el" | "las";
}

export interface Provincia {
  name: string;
  atlas: string;
  comunidad: string;
}

export const COMUNIDADES: Comunidad[] = [
  { name: "Andalucía", capitals: ["Sevilla"], points: [[-5.98, 37.39]], atlas: "Andalucía",
    provinces: ["Almería", "Cádiz", "Córdoba", "Granada", "Huelva", "Jaén", "Málaga", "Sevilla"] },
  { name: "Aragón", capitals: ["Zaragoza"], points: [[-0.88, 41.65]], atlas: "Aragón",
    provinces: ["Huesca", "Teruel", "Zaragoza"] },
  { name: "Asturias", capitals: ["Oviedo"], points: [[-5.85, 43.36]], atlas: "Principado de Asturias",
    provinces: ["Asturias"] },
  { name: "Islas Baleares", art: "las", capitals: ["Palma"], points: [[2.65, 39.57]], atlas: "Illes Balears",
    provinces: ["Baleares"] },
  { name: "Canarias", capitals: ["Santa Cruz de Tenerife", "Las Palmas de Gran Canaria"], points: [[-16.25, 28.46], [-15.43, 28.12]], atlas: "Canarias",
    provinces: ["Las Palmas", "Santa Cruz de Tenerife"],
    note: "Canarias tiene capitalidad compartida: Santa Cruz de Tenerife y Las Palmas de Gran Canaria." },
  { name: "Cantabria", capitals: ["Santander"], points: [[-3.81, 43.46]], atlas: "Cantabria",
    provinces: ["Cantabria"] },
  { name: "Castilla-La Mancha", capitals: ["Toledo"], points: [[-4.02, 39.86]], atlas: "Castilla-La Mancha",
    provinces: ["Albacete", "Ciudad Real", "Cuenca", "Guadalajara", "Toledo"] },
  { name: "Castilla y León", capitals: ["Valladolid"], points: [[-4.72, 41.65]], atlas: "Castilla y León",
    provinces: ["Ávila", "Burgos", "León", "Palencia", "Salamanca", "Segovia", "Soria", "Valladolid", "Zamora"],
    note: "Su Estatuto no fija capital, pero las Cortes y la Junta tienen su sede en Valladolid." },
  { name: "Cataluña", capitals: ["Barcelona"], points: [[2.17, 41.39]], atlas: "Cataluña/Catalunya",
    provinces: ["Barcelona", "Girona", "Lleida", "Tarragona"] },
  { name: "Comunidad Valenciana", art: "la", capitals: ["Valencia"], points: [[-0.38, 39.47]], atlas: "Comunitat Valenciana",
    provinces: ["Alicante", "Castellón", "Valencia"] },
  { name: "Extremadura", capitals: ["Mérida"], points: [[-6.34, 38.92]], atlas: "Extremadura",
    provinces: ["Badajoz", "Cáceres"] },
  { name: "Galicia", capitals: ["Santiago de Compostela"], points: [[-8.54, 42.88]], atlas: "Galicia",
    provinces: ["A Coruña", "Lugo", "Ourense", "Pontevedra"] },
  { name: "Comunidad de Madrid", art: "la", capitals: ["Madrid"], points: [[-3.70, 40.42]], atlas: "Comunidad de Madrid",
    provinces: ["Madrid"] },
  { name: "Región de Murcia", art: "la", capitals: ["Murcia"], points: [[-1.13, 37.99]], atlas: "Región de Murcia",
    provinces: ["Murcia"] },
  { name: "Navarra", capitals: ["Pamplona"], points: [[-1.64, 42.81]], atlas: "Comunidad Foral de Navarra",
    provinces: ["Navarra"] },
  { name: "País Vasco", art: "el", capitals: ["Vitoria-Gasteiz"], points: [[-2.67, 42.85]], atlas: "País Vasco/Euskadi",
    provinces: ["Álava", "Bizkaia", "Gipuzkoa"],
    note: "El Parlamento y el Gobierno Vasco tienen su sede en Vitoria-Gasteiz." },
  { name: "La Rioja", capitals: ["Logroño"], points: [[-2.45, 42.47]], atlas: "La Rioja",
    provinces: ["La Rioja"] },
  { name: "Ceuta", capitals: ["Ceuta"], points: [[-5.32, 35.89]], atlas: "Ciudad Autónoma de Ceuta",
    provinces: [], note: "Ceuta es una ciudad autónoma." },
  { name: "Melilla", capitals: ["Melilla"], points: [[-2.94, 35.29]], atlas: "Ciudad Autónoma de Melilla",
    provinces: [], note: "Melilla es una ciudad autónoma." },
];

/** Nombres de provincia del mapa (es-atlas) que se muestran de otra forma. */
const PROV_ATLAS: Record<string, string> = {
  "Alicante": "Alacant/Alicante",
  "Castellón": "Castelló/Castellón",
  "Valencia": "València/Valencia",
  "Álava": "Araba/Álava",
  "Baleares": "Illes Balears",
};

export const PROVINCIAS: Provincia[] = COMUNIDADES
  .flatMap(c => c.provinces.map(p => ({ name: p, atlas: PROV_ATLAS[p] || p, comunidad: c.name })))
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

/** Texto de la capital de una comunidad: "Toledo" o "Santa Cruz de Tenerife y Las Palmas de Gran Canaria". */
export const capitalText = (c: Comunidad) => c.capitals.join(" y ");

/** Comunidades con más de una provincia (las que tienen sentido en el modo "De memoria"). */
export const MULTIPROVINCIALES = COMUNIDADES.filter(c => c.provinces.length > 1);

export const comunidadDe = (provincia: string) => COMUNIDADES.find(c => c.provinces.includes(provincia))!;

/** "la Región de Murcia", "el País Vasco", "Aragón" */
export const conArticulo = (c: Comunidad) => c.art ? `${c.art} ${c.name}` : c.name;
/** "de la Región de Murcia", "del País Vasco", "de Aragón" */
export const deComunidad = (c: Comunidad) => c.art === "el" ? `del ${c.name}` : `de ${conArticulo(c)}`;
