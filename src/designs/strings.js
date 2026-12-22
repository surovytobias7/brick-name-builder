// Texts of the "Designs" tab (Slovak only). Buttons shared with the generator come from src/i18n/strings.js.

/** Colour names as adjectives for "kocka" (feminine). */
const COLORS = {
  red: 'červená', green: 'zelená', blue: 'modrá', yellow: 'žltá', orange: 'oranžová', lime: 'limetková', azure: 'tyrkysová', darkblue: 'tmavomodrá',
  purple: 'fialová', pink: 'ružová', white: 'biela', lightgrey: 'svetlosivá', darkgrey: 'tmavosivá', black: 'čierna', tan: 'béžová', brown: 'hnedá',
  coral: 'koralová', mediumazure: 'tyrkysová', lavender: 'levanduľová', nougat: 'svetlohnedá', reddishbrown: 'červenohnedá', darkpink: 'tmavoružová', mediumlavender: 'svetlofialová',
  pearlgold: 'zlatá',
};

const DECOS = {
  heart: 'srdiečko',
  flower: 'kvietok',
  sunflower: 'kvet s listami',
  bouquet: 'kytica kvetov',
  stalk: 'zatočená rastlinka',
  dial: 'okrúhla dlaždica s ciferníkom',
};

const piecesWord = (n) => (n === 1 ? 'dielik' : n >= 2 && n <= 4 ? 'dieliky' : 'dielikov');
const stepsWord = (n) => (n === 1 ? 'krok' : n >= 2 && n <= 4 ? 'kroky' : 'krokov');

const layersWord = (n) => (n === 1 ? 'vrstva' : n >= 2 && n <= 4 ? 'vrstvy' : 'vrstiev');

export const DS = {
  title: 'Hotové návrhy',
  intro: 'Osem modelov, ktoré sú naozaj postavené, presne v ich farbách a s ozdobami. Otoč si ich v 3D, pozri sa spredu aj zozadu, spočítaj dieliky a stiahni si návod.',
  pickLabel: 'Vyber návrh',
  variants: { blue: 'modré', nougat: 'hnedé', tan: 'béžové' },
  sideLabel: 'Pohľad:',
  front: 'Spredu',
  back: 'Zozadu',
  dragHint: 'Potiahni a model sa otočí — kolieskom priblížiš',
  dragHintTouch: 'Potiahni prstom do strany a model sa otočí — dvoma prstami priblížiš',
  statBricks: 'Kocky',
  statDecos: 'Ozdoby',
  statSize: 'Rozmer',
  colorsTitle: 'Farby kociek',
  decosTitle: 'Ozdoby',
  basesTitle: 'Podklad',
  partsTitle: 'Potrebné dieliky:',
  buildTitle: 'Postav si ho naozaj!',
  buildHint: 'Návod krok za krokom, vrstvu po vrstve, ozdoby nakoniec. Texty v brožúrke si môžeš upraviť.',
  statPieces: 'Dieliky',
  statSteps: 'Kroky',
  partsColorsTitle: 'Farby dielikov',
  colorName: (c) => COLORS[c] ?? c,
  decoName: (shape) => DECOS[shape] ?? shape,
  pieceLabel: (item) =>
    item.kind === 'part'
      ? `${item.name}, ${COLORS[item.color] ?? item.color}`
      : item.kind === 'baseplate'
      ? `${item.round ? 'okrúhla platňa' : 'platňa'} ${item.dims.replace('x', '×')}, ${COLORS[item.color]}`
      : item.kind === 'deco'
        ? `${DECOS[item.shape]}, ${COLORS[item.color]}`
        : `kocka ${item.dims.replace('x', '×')} ${COLORS[item.color]}`,
  sizeValue: (w, d) => `${w}×${d}`,
  sizeTitle: (w, d) => `${w} × ${d} výstupkov`,
  partsSubtitle: (n) => `Hotový návrh · ${n} ${piecesWord(n)}`,
  partsTips: [
    'Najprv si roztrieď dieliky podľa farieb a tvarov.',
    'Telo a hlava sa stavajú zvlášť (vrecúško 1 a 2), nakoniec hlavu nasadíš na krk.',
    'Hlava stojí bokom: dieliky tváre sa nacvakajú na výstupky rohovej spojky, ktoré mieria dopredu.',
    'Hviezdičky nacvakni na parohy až nakoniec, ľahko sa ohnú.',
  ],
  partsBuildHint: 'Návod krok za krokom: najprv telo, potom hlava, nakoniec ich spojíš. Texty v brožúrke si môžeš upraviť.',
  stepsCount: (n) => `${n} ${stepsWord(n)}`,
  piecesCount: (n) => `${n} ${piecesWord(n)}`,
  pdfSubtitle: (layers) => `Hotový návrh · ${layers} ${layersWord(layers)} kociek`,
  pdfTips: [
    'Najprv si roztrieď kocky podľa farieb — každá vrstva pôjde rýchlejšie.',
    'Stavaj po vrstvách a každú kocku poriadne pritlač.',
    'Kocky trčiace nad medzerou drží vrstva nad nimi.',
    'Ozdoby pridaj až nakoniec, na výstupky z posledného kroku.',
  ],
  fileName: (id) => `${id}-navrh-z-kociek.pdf`,
  sheetTitle: 'Plánik na jeden papier A4',
  sheetHint: 'Celý návod na jednom papieri. Tlač na skutočnú veľkosť (100 %). Použijú sa aj tvoje texty z editora: nadpis, venovanie a texty ku krokom.',
  sheetButton: 'Všetky kroky na 1 strane A4 🖨️',
  zineButton: 'Skladačka: knižočka z 1 A4, bez strihania 📖',
  zineHint: 'Vytlač na šírku. Papier prelož po prerušovaných čiarach ako harmoniku (raz dozadu, raz dopredu) – vznikne malá knižočka s obalom navrchu, ktorá sa dá rozložiť a čítať zľava doprava.',
  sheetShort: 'Na 1 stranu A4 🖨️',
  zineShort: 'Skladačka z 1 A4 📖',
  sheetBusy: 'Pripravujem plánik…',
  sheetError: 'Plánik sa nepodarilo vytvoriť. Skús to znova.',
  sheetTexts: {
    partsTitle: 'Potrebné dieliky',
    done: 'Hotovo!',
    pieces: (n) => `${n} ${piecesWord(n)}`,
    steps: (n) => `${n} ${stepsWord(n)}`,
    sheetFooter: 'Brick Name Builder · tlač na skutočnú veľkosť (100 %)',
    foldHere: 'prelož'
  },
  printShort: 'Na tlač (A5) 🖨️',
  printLabel: 'Stiahnuť na tlač: 2 strany A5 na A4 🖨️',
  printHint: 'Na každom papieri A4 sú dve strany návodu pod sebou. Tlač na skutočnú veľkosť (100 %) a rozstrihni po prerušovanej čiare.',
};
