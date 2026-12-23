export type JmbgCountry = "BA" | "HR" | "ME" | "MK" | "RS" | "SI";

export type Region = {
  country: JmbgCountry | null;
  foreigner: boolean;
  municipalities: readonly string[];
};

const SERBIAN_MUNICIPALITIES: Readonly<Record<string, readonly string[]>> = {
  "71": ["Beograd"],
  "72": ["Aranđelovac", "Batočina", "Despotovac", "Jagodina", "Knić", "Kragujevac", "Lapovo", "Paraćin", "Rača", "Rekovac", "Svilajnac", "Topola", "Ćuprija"],
  "73": ["Aleksinac", "Babušnica", "Bela Palanka", "Blace", "Dimitrovgrad", "Doljevac", "Gadžin Han", "Kuršumlija", "Merošina", "Niš", "Niška Banja", "Pirot", "Prokuplje", "Ražanj", "Svrljig", "Žitorađa"],
  "74": ["Bojnik", "Bosilegrad", "Bujanovac", "Crna Trava", "Lebane", "Leskovac", "Medveđa", "Preševo", "Surdulica", "Trgovište", "Vladičin Han", "Vlasotince", "Vranje"],
  "75": ["Boljevac", "Bor", "Kladovo", "Knjaževac", "Majdanpek", "Negotin", "Soko Banja", "Zaječar"],
  "76": ["Golubac", "Kučevo", "Malo Crniće", "Petrovac na Mlavi", "Požarevac", "Smederevo", "Smederevska Palanka", "Velika Plana", "Veliko Gradište", "Žabari", "Žagubica"],
  "77": ["Bogatić", "Koceljeva", "Krupanj", "Lajkovac", "Loznica", "Ljig", "Ljubovija", "Mali Zvornik", "Mionica", "Osečina", "Ub", "Valjevo", "Vladimirci", "Šabac"],
  "78": ["Aleksandrovac", "Brus", "Gornji Milanovac", "Kraljevo", "Kruševac", "Lučani", "Novi Pazar", "Raška", "Sjenica", "Trstenik", "Tutin", "Varvarin", "Vrnjačka Banja", "Ćićevac", "Čačak"],
  "79": ["Arilje", "Bajina Bašta", "Ivanjica", "Kosjerić", "Nova Varoš", "Požega", "Priboj", "Prijepolje", "Užice", "Čajetina"],
  "80": ["Bač", "Bačka Palanka", "Bački Petrovac", "Beočin", "Novi Sad", "Sremski Karlovci", "Temerin", "Titel", "Žabalj"],
  "81": ["Apatin", "Odžaci", "Sombor"],
  "82": ["Ada", "Bačka Topola", "Kanjiža", "Kula", "Mali Iđoš", "Senta", "Subotica"],
  "83": ["Bečej", "Srbobran", "Vrbas"],
  "84": ["Kikinda", "Nova Crnja", "Novi Kneževac", "Čoka"],
  "85": ["Novi Bečej", "Sečanj", "Zrenjanin", "Žitište"],
  "86": ["Alibunar", "Kovačica", "Kovin", "Opovo", "Pančevo"],
  "87": ["Bela Crkva", "Plandište", "Vršac"],
  "88": ["Inđija", "Irig", "Pećinci", "Ruma", "Stara Pazova"],
  "89": ["Sremska Mitrovica", "Šid"],
  "91": ["Glogovac", "Kosovo Polje", "Lipljan", "Novo Brdo", "Obilić", "Podujevo", "Priština"],
  "92": ["Kosovska Mitrovica", "Leposavić", "Srbica", "Vučitrn", "Zubin Potok", "Zvečan"],
  "93": ["Dečani", "Istok", "Klina", "Peć"],
  "94": ["Đakovica"],
  "95": ["Dragaš", "Gora", "Mališevo", "Opolje", "Orahovac", "Prizren", "Suva Reka"],
  "96": ["Kačanik", "Uroševac", "Štimlje", "Štrpce"],
  "97": ["Gnjilane", "Kosovska Kamenica", "Vitina"],
};

export const SERBIAN_REGION_CODES: readonly string[] = Object.keys(
  SERBIAN_MUNICIPALITIES
);

function region(country: JmbgCountry | null, foreigner = false): Region {
  return { country, foreigner, municipalities: [] };
}

function findForeignerCountry(code: number): JmbgCountry | null {
  if (code === 1) return "BA";
  if (code === 2) return "ME";
  if (code === 3) return "HR";
  if (code === 4) return "MK";
  if (code === 5) return "SI";
  if ((code >= 6 && code <= 8) || code === 66) return "RS";
  return null;
}

export function findRegion(regionCode: string): Region | null {
  const code = Number(regionCode);
  const municipalities = SERBIAN_MUNICIPALITIES[regionCode];

  if (municipalities)
    return {
      country: "RS",
      foreigner: false,
      municipalities: [...municipalities],
    };

  if (code === 0 || code === 9) return region(null);
  if (code <= 8 || (code >= 60 && code <= 69))
    return region(findForeignerCountry(code), true);
  if (code <= 19) return region("BA");
  if (code >= 21 && code <= 29) return region("ME");
  if (code >= 30 && code <= 39) return region("HR");
  if (code >= 41 && code <= 49) return region("MK");
  if (code >= 50 && code <= 59) return region("SI");
  if (code === 70) return region("RS");

  return null;
}
