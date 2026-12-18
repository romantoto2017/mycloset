/** Taxonomía cerrada del ropero. `angle`: cómo se fotografía (spec 3.4). `group`: carrusel/capa en outfits. */
export type Group = "cabeza" | "torso-interior" | "torso-exterior" | "piernas" | "pies" | "accesorios";

export type Category = {
  id: string;
  label: string;
  group: Group;
  angle: "top" | "front";
  /** Puede tener varias piezas sueltas (pares, aros…): relaja el chequeo de "una sola pieza". */
  multiPiece: boolean;
  parent?: "joyeria";
};

const c = (id: string, label: string, group: Group, angle: "top" | "front" = "top", multiPiece = false, parent?: "joyeria"): Category => ({
  id, label, group, angle, multiPiece, ...(parent ? { parent } : {}),
});

export const CATEGORIES: Category[] = [
  c("remeras", "Remeras", "torso-interior"),
  c("camisas", "Camisas", "torso-interior"),
  c("buzos", "Buzos", "torso-exterior"),
  c("sweaters", "Sweaters", "torso-exterior"),
  c("camperas", "Camperas", "torso-exterior"),
  c("sacos", "Sacos", "torso-exterior"),
  c("vestidos", "Vestidos", "torso-interior"),
  c("pantalones", "Pantalones", "piernas"),
  c("jeans", "Jeans", "piernas"),
  c("shorts", "Shorts", "piernas"),
  c("polleras", "Polleras", "piernas"),
  c("championes", "Championes", "pies", "front", true),
  c("zapatos", "Zapatos", "pies", "front", true),
  c("botas", "Botas", "pies", "front", true),
  c("sandalias", "Sandalias", "pies", "front", true),
  c("gorros", "Gorros", "cabeza", "front"),
  c("lentes", "Lentes", "cabeza", "front", true),
  c("bolsos", "Bolsos", "accesorios", "front"),
  c("cinturones", "Cinturones", "accesorios"),
  c("anillos", "Anillos", "accesorios", "top", true, "joyeria"),
  c("collares", "Collares", "accesorios", "top", false, "joyeria"),
  c("pulseras", "Pulseras", "accesorios", "top", true, "joyeria"),
  c("aros", "Aros", "cabeza", "top", true, "joyeria"),
  c("relojes", "Relojes", "accesorios", "front"),
  c("otros", "Otros accesorios", "accesorios", "top", true),
];

export type CategoryId = (typeof CATEGORIES)[number]["id"];

const byId = new Map(CATEGORIES.map((x) => [x.id, x]));
export const getCategory = (id: string) => byId.get(id);
export const categoryLabel = (id: string) => byId.get(id)?.label ?? id;

/** Filtro: "joyeria" abarca sus cuatro subcategorías. */
export const FILTER_CATEGORIES: { id: string; label: string }[] = CATEGORIES.flatMap((x) =>
  x.parent ? (x.id === "anillos" ? [{ id: "joyeria", label: "Joyería" }] : []) : [{ id: x.id, label: x.label }],
);

export const SEASONS = [
  { id: "verano", label: "Verano" },
  { id: "invierno", label: "Invierno" },
  { id: "media", label: "Media estación" },
  { id: "todo", label: "Todo el año" },
] as const;
export type Season = (typeof SEASONS)[number]["id"];
