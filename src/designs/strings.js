// Texts of the "Designs" tab (Slovak only). Buttons shared with the generator come from src/i18n/strings.js.

/** Colour names as adjectives for "kocka" (feminine). */
const COLORS = {
  red: 'červená', green: 'zelená', blue: 'modrá', yellow: 'žltá', orange: 'oranžová', lime: 'limetková', azure: 'tyrkysová', darkblue: 'tmavomodrá',
  purple: 'fialová', pink: 'ružová', white: 'biela', lightgrey: 'svetlosivá', darkgrey: 'tmavosivá', black: 'čierna', tan: 'béžová', brown: 'hnedá',
  coral: 'koralová', mediumazure: 'tyrkysová', lavender: 'levanduľová', nougat: 'svetlohnedá', reddishbrown: 'červenohnedá', darkpink: 'tmavoružová', mediumlavender: 'svetlofialová',
};

const DECOS = {
  heart: 'srdiečko',
  flower: 'kvietok',
  sunflower: 'kvet s listami',
  bouquet: 'kytica kvetov',
  stalk: 'zatočená rastlinka',
  dial: 'okrúhla dlaždica s ciferníkom',
};

const layersWord = (n) => (n === 1 ? 'vrstva' : n >= 2 && n <= 4 ? 'vrstvy' : 'vrstiev');

export const DS = {
  title: 'Hotové návrhy',
  intro: 'Sedem modelov, ktoré sú naozaj postavené, presne v ich farbách a s ozdobami. Otoč si ich v 3D, pozri sa spredu aj zozadu, spočítaj dieliky a stiahni si návod.',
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
  colorName: (c) => COLORS[c] ?? c,
  decoName: (shape) => DECOS[shape] ?? shape,
  pieceLabel: (item) =>
    item.kind === 'baseplate'
      ? `${item.round ? 'okrúhla platňa' : 'platňa'} ${item.dims.replace('x', '×')}, ${COLORS[item.color]}`
      : item.kind === 'deco'
        ? `${DECOS[item.shape]}, ${COLORS[item.color]}`
        : `kocka ${item.dims.replace('x', '×')} ${COLORS[item.color]}`,
  sizeValue: (w, d) => `${w}×${d}`,
  sizeTitle: (w, d) => `${w} × ${d} výstupkov`,
  pdfSubtitle: (layers) => `Hotový návrh · ${layers} ${layersWord(layers)} kociek`,
  pdfTips: [
    'Najprv si roztrieď kocky podľa farieb — každá vrstva pôjde rýchlejšie.',
    'Stavaj po vrstvách a každú kocku poriadne pritlač.',
    'Kocky trčiace nad medzerou drží vrstva nad nimi.',
    'Ozdoby pridaj až nakoniec, na výstupky z posledného kroku.',
  ],
  fileName: (id) => `${id}-navrh-z-kociek.pdf`,
  printShort: 'Na tlač (A5) 🖨️',
  printLabel: 'Stiahnuť na tlač: 2 strany A5 na A4 🖨️',
  printHint: 'Na každom papieri A4 sú dve strany návodu pod sebou. Tlač na skutočnú veľkosť (100 %) a rozstrihni po prerušovanej čiare.',
};
