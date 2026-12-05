// UI strings for the generator (EN / ES). Static pages have their own copy in /site.
export const LANG_KEY = 'brick-name-builder-lang';
export const LOCALES = ['en', 'es', 'sk'];
/** Home page of each language (relative to the site root). */
export const HOME_PAGES = { en: '', es: 'es.html', sk: 'sk.html' };

const COLOR_NAMES = {
  en: { red: 'red', green: 'green', blue: 'blue', yellow: 'yellow', grey: 'grey' },
  es: { red: 'roja', green: 'verde', blue: 'azul', yellow: 'amarilla', grey: 'gris' },
};
const COLOR_NAMES_M = { red: 'rojo', green: 'verde', blue: 'azul', yellow: 'amarillo', grey: 'gris' };
const COLOR_NAMES_SK = { red: 'červená', green: 'zelená', blue: 'modrá', yellow: 'žltá', grey: 'sivá' };

/** Slovak plural: 1 kus, 2–4 kusy, 5+ kusov. */
export function skPlural(n, one, few, many) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

export const STRINGS = {
  en: {
    brand: 'Brick Name Builder',
    skipToGenerator: 'Skip to generator',
    headerTagline: 'Build your name with brick-style blocks — free online generator',
    rootLabel: 'Brick name generator',
    mainLabel: 'Brick name builder',
    languageLabel: 'Language',
    english: 'English',
    spanish: 'Spanish',
    slovak: 'Slovak',
    enterName: 'Enter your name:',
    placeholder: 'TYPE YOUR NAME',
    maxChars: 'Maximum 20 characters',
    unsupported: (chars) => `Not in the brick alphabet yet: ${chars} — it leaves an empty slot.`,
    viewLabel: 'View:',
    flatTitle: 'Flat',
    volumeTitle: 'Volume',
    sizeLabel: 'Size:',
    sizeTitles: { s: 'Small', m: 'Medium', l: 'Large' },
    baseplateLabel: 'Baseplate:',
    dragHint: 'Drag to spin your name — scroll to zoom',
    loading3d: 'Loading 3D view…',
    webglError: 'Your browser could not start the 3D view. Try the 2D view instead.',
    emptyPreview: 'Type a name above to see it built in bricks.',
    baseplatesNeeded: (n) => `${n} baseplates needed for this name`,
    buildTitle: 'Build it in real life!',
    buildHint: 'A printable step-by-step booklet with every piece, just like a real set manual.',
    statPieces: 'Pieces',
    statBaseplates: 'Baseplates',
    statSize: 'Footprint',
    previewTitle: 'Preview',
    customizeTitle: 'Customize the booklet',
    dedicationLabel: 'Cover dedication',
    dedicationPlaceholder: 'e.g. Happy 8th birthday!',
    noteLabel: 'Your own text (its own page in the booklet)',
    notePlaceholder: 'A message, building tips, a little story…',
    customSaved: 'Saved in this browser for next time.',
    customClear: 'Clear',
    customActive: 'custom text',
    pdfNoteTitle: 'A note for the builder',
    controlsTitle: 'Design',
    instructionsCta: 'Download building instructions (PDF) 📄',
    instructionsGenerating: 'Building your PDF…',
    instructionsError: 'The PDF could not be created. Please try again.',
    instructionsNeedName: 'Type a name first to get instructions.',
    piecesNeeded: 'Pieces needed:',
    totalPieces: (n) => `${n} pieces in total`,
    pieceLabel: (item) =>
      item.kind === 'baseplate'
        ? `${item.dims} baseplate`
        : `${item.dims} ${COLOR_NAMES.en[item.color]} ${item.kind}`,
    // PDF
    fileName: (name) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-brick-instructions.pdf`,
    pdfTitle: 'Building instructions',
    pdfIntro: 'Every step, every piece and the standard part numbers.',
    pdfViewLabel: 'View',
    pdfViewFlat: 'Flat mosaic',
    pdfViewVolume: '3D standing letters',
    pdfSizeLabel: 'Letter size',
    pdfStepsLabel: 'Steps',
    pdfTotalPiecesLabel: 'Total pieces',
    pdfDimensionsLabel: 'Finished size',
    pdfDimensions: (w, d, h) => `${w.toFixed(1)} × ${d.toFixed(1)} × ${h.toFixed(1)} cm`,
    pdfPartsTitle: 'Parts list',
    pdfPartsIntro: 'Part numbers are the standard design IDs used by brick shops and BrickLink.',
    pdfPartsPiece: 'Piece',
    pdfPartsRef: 'Part no.',
    pdfPartsQty: 'Qty',
    pdfStepHeading: (i, n) => `Step ${i} of ${n}`,
    pdfStepLayer: (i) => `Brick layer ${i}`,
    pdfStepLetter: (c) => `Letter ${c}`,
    pdfStepPlate: (i) => `Baseplate ${i}`,
    pdfStepPieces: 'Pieces for this step',
    pdfGhostHint: 'Grey pieces are already in place from earlier steps.',
    pdfTipsTitle: 'Before you start',
    pdfTips: [
      'Sort the pieces by colour and size first — every step goes faster.',
      'Build one layer at a time and press it down firmly before moving on.',
      'Joints are staggered on purpose: never stack two seams on top of each other.',
      'No baseplate? Any flat plate of the same size works just as well.',
    ],
    pdfFooter: 'Brick Name Builder — build any name in bricks',
    pdfDisclaimer: 'LEGO® is a trademark of LEGO Juris A/S. Brick Name Builder is an independent project, not associated with or endorsed by The LEGO Group. Part numbers are the standard design IDs used to find pieces.',
    pdfPage: (i, n) => `${i} / ${n}`,
  },
  es: {
    brand: 'Brick Name Builder',
    skipToGenerator: 'Saltar al generador',
    headerTagline: 'Crea tu nombre con bloques de construcción — generador online gratuito',
    rootLabel: 'Generador de nombres en bloques',
    mainLabel: 'Constructor de nombres en bloques',
    languageLabel: 'Idioma',
    english: 'Inglés',
    spanish: 'Español',
    slovak: 'Eslovaco',
    enterName: 'Escribe tu nombre:',
    placeholder: 'ESCRIBE TU NOMBRE',
    maxChars: 'Máximo 20 caracteres',
    unsupported: (chars) => `Todavía no están en el alfabeto: ${chars} — dejan un hueco vacío.`,
    viewLabel: 'Vista:',
    flatTitle: 'Plano',
    volumeTitle: 'Volumen',
    sizeLabel: 'Tamaño:',
    sizeTitles: { s: 'Pequeño', m: 'Mediano', l: 'Grande' },
    baseplateLabel: 'Placa base:',
    dragHint: 'Arrastra para girar tu nombre — rueda para hacer zoom',
    loading3d: 'Cargando vista 3D…',
    webglError: 'Tu navegador no ha podido iniciar la vista 3D. Prueba la vista 2D.',
    emptyPreview: 'Escribe un nombre arriba para verlo construido en bloques.',
    baseplatesNeeded: (n) => `Este nombre necesita ${n} placas base`,
    buildTitle: '¡Constrúyelo en la vida real!',
    buildHint: 'Un cuadernillo imprimible paso a paso con todas las piezas, como el manual de un set real.',
    statPieces: 'Piezas',
    statBaseplates: 'Placas base',
    statSize: 'Superficie',
    previewTitle: 'Vista previa',
    customizeTitle: 'Personalizar el cuadernillo',
    dedicationLabel: 'Dedicatoria en la portada',
    dedicationPlaceholder: 'p. ej. ¡Feliz 8.º cumpleaños!',
    noteLabel: 'Tu propio texto (página propia en el cuadernillo)',
    notePlaceholder: 'Un mensaje, consejos de montaje, una pequeña historia…',
    customSaved: 'Se guarda en este navegador para la próxima vez.',
    customClear: 'Borrar',
    customActive: 'texto propio',
    pdfNoteTitle: 'Una nota para quien construye',
    controlsTitle: 'Diseño',
    instructionsCta: 'Descargar instrucciones (PDF) 📄',
    instructionsGenerating: 'Creando tu PDF…',
    instructionsError: 'No se ha podido crear el PDF. Inténtalo otra vez.',
    instructionsNeedName: 'Escribe primero un nombre para obtener las instrucciones.',
    piecesNeeded: 'Piezas necesarias:',
    totalPieces: (n) => `${n} piezas en total`,
    pieceLabel: (item) =>
      item.kind === 'baseplate'
        ? `placa base ${item.dims}`
        : item.kind === 'plate'
          ? `placa ${item.dims} ${COLOR_NAMES.es[item.color]}`
          : `ladrillo ${item.dims} ${COLOR_NAMES_M[item.color]}`,
    fileName: (name) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-instrucciones-bloques.pdf`,
    pdfTitle: 'Instrucciones de montaje',
    pdfIntro: 'Todos los pasos, todas las piezas y las referencias estándar.',
    pdfViewLabel: 'Vista',
    pdfViewFlat: 'Mosaico plano',
    pdfViewVolume: 'Letras 3D de pie',
    pdfSizeLabel: 'Tamaño de letra',
    pdfStepsLabel: 'Pasos',
    pdfTotalPiecesLabel: 'Piezas en total',
    pdfDimensionsLabel: 'Medidas finales',
    pdfDimensions: (w, d, h) => `${w.toFixed(1)} × ${d.toFixed(1)} × ${h.toFixed(1)} cm`,
    pdfPartsTitle: 'Lista de piezas',
    pdfPartsIntro: 'Las referencias son los design ID estándar: búscalas en tiendas de piezas o en BrickLink.',
    pdfPartsPiece: 'Pieza',
    pdfPartsRef: 'Ref.',
    pdfPartsQty: 'Cant.',
    pdfStepHeading: (i, n) => `Paso ${i} de ${n}`,
    pdfStepLayer: (i) => `Capa ${i}`,
    pdfStepLetter: (c) => `Letra ${c}`,
    pdfStepPlate: (i) => `Placa base ${i}`,
    pdfStepPieces: 'Piezas de este paso',
    pdfGhostHint: 'En gris, lo que ya has montado en los pasos anteriores.',
    pdfTipsTitle: 'Antes de empezar',
    pdfTips: [
      'Separa las piezas por color y tamaño: cada paso irá más rápido.',
      'Monta capa a capa y aprieta bien antes de seguir.',
      'Las juntas van alternadas a propósito: nunca apiles dos uniones seguidas.',
      '¿No tienes placa base? Cualquier placa lisa del mismo tamaño sirve.',
    ],
    pdfFooter: 'Brick Name Builder — crea cualquier nombre en bloques',
    pdfDisclaimer: 'LEGO® es una marca de LEGO Juris A/S. Brick Name Builder es un proyecto independiente, no asociado ni respaldado por The LEGO Group. Las referencias son los design ID estándar para encontrar las piezas.',
    pdfPage: (i, n) => `${i} / ${n}`,
  },
  sk: {
    brand: 'Brick Name Builder',
    pdfFont: 'dejavu',
    skipToGenerator: 'Preskočiť na generátor',
    headerTagline: 'Postav si svoje meno zo stavebnicových kociek — bezplatný online generátor',
    rootLabel: 'Generátor mien z kociek',
    mainLabel: 'Stavač mien z kociek',
    languageLabel: 'Jazyk',
    english: 'Angličtina',
    spanish: 'Španielčina',
    slovak: 'Slovenčina',
    enterName: 'Zadaj svoje meno:',
    placeholder: 'NAPÍŠ SVOJE MENO',
    maxChars: 'Najviac 20 znakov',
    unsupported: (chars) => `Zatiaľ nie je v abecede kociek: ${chars} — nechá prázdne miesto.`,
    viewLabel: 'Pohľad:',
    flatTitle: 'Plocho',
    volumeTitle: 'Priestorovo',
    sizeLabel: 'Veľkosť:',
    sizeTitles: { s: 'Malá', m: 'Stredná', l: 'Veľká' },
    baseplateLabel: 'Podložka:',
    dragHint: 'Potiahni a otoč svoje meno — kolieskom priblížiš',
    loading3d: 'Načítava sa 3D pohľad…',
    webglError: 'Prehliadač nedokázal spustiť 3D pohľad. Skús 2D pohľad.',
    emptyPreview: 'Napíš meno vyššie a uvidíš ho postavené z kociek.',
    baseplatesNeeded: (n) => `Toto meno potrebuje ${n} ${skPlural(n, 'podložku', 'podložky', 'podložiek')}`,
    buildTitle: 'Postav si ho naozaj!',
    buildHint: 'Návod na vytlačenie krok za krokom so všetkými dielcami, ako pri skutočnej stavebnici.',
    statPieces: 'Dielce',
    statBaseplates: 'Podložky',
    statSize: 'Rozmer',
    previewTitle: 'Náhľad',
    customizeTitle: 'Prispôsobiť návod',
    dedicationLabel: 'Venovanie na obálke',
    dedicationPlaceholder: 'napr. Všetko najlepšie k 8. narodeninám!',
    noteLabel: 'Vlastný text (samostatná strana v návode)',
    notePlaceholder: 'Odkaz, rady k stavbe, krátky príbeh…',
    customSaved: 'Uloží sa v tomto prehliadači aj na nabudúce.',
    customClear: 'Vymazať',
    customActive: 'vlastný text',
    pdfNoteTitle: 'Odkaz pre staviteľa',
    controlsTitle: 'Návrh',
    instructionsCta: 'Stiahnuť návod na stavbu (PDF) 📄',
    instructionsGenerating: 'Vytvára sa tvoje PDF…',
    instructionsError: 'PDF sa nepodarilo vytvoriť. Skús to znova.',
    instructionsNeedName: 'Najprv napíš meno, potom dostaneš návod.',
    piecesNeeded: 'Potrebné dielce:',
    totalPieces: (n) => `${n} ${skPlural(n, 'dielec', 'dielce', 'dielcov')} spolu`,
    pieceLabel: (item) =>
      item.kind === 'baseplate'
        ? `podložka ${item.dims}`
        : item.kind === 'plate'
          ? `platnička ${item.dims} ${COLOR_NAMES_SK[item.color]}`
          : `kocka ${item.dims} ${COLOR_NAMES_SK[item.color]}`,
    fileName: (name) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-navod-na-stavbu.pdf`,
    pdfTitle: 'Návod na stavbu',
    pdfIntro: 'Každý krok, každý dielec a štandardné čísla dielov.',
    pdfViewLabel: 'Pohľad',
    pdfViewFlat: 'Plochá mozaika',
    pdfViewVolume: 'Stojace 3D písmená',
    pdfSizeLabel: 'Veľkosť písmen',
    pdfStepsLabel: 'Kroky',
    pdfTotalPiecesLabel: 'Dielce spolu',
    pdfDimensionsLabel: 'Hotové rozmery',
    pdfDimensions: (w, d, h) => `${w.toFixed(1).replace('.', ',')} × ${d.toFixed(1).replace('.', ',')} × ${h.toFixed(1).replace('.', ',')} cm`,
    pdfPartsTitle: 'Zoznam dielcov',
    pdfPartsIntro: 'Čísla dielov sú štandardné design ID — nájdeš ich v obchodoch s dielcami alebo na BrickLinku.',
    pdfPartsPiece: 'Dielec',
    pdfPartsRef: 'Číslo dielu',
    pdfPartsQty: 'Ks',
    pdfStepHeading: (i, n) => `Krok ${i} z ${n}`,
    pdfStepLayer: (i) => `Vrstva ${i}`,
    pdfStepLetter: (c) => `Písmeno ${c}`,
    pdfStepPlate: (i) => `Podložka ${i}`,
    pdfStepPieces: 'Dielce v tomto kroku',
    pdfGhostHint: 'Sivé dielce sú už osadené z predchádzajúcich krokov.',
    pdfTipsTitle: 'Skôr než začneš',
    pdfTips: [
      'Najprv roztrieď dielce podľa farby a veľkosti — každý krok pôjde rýchlejšie.',
      'Stavaj po jednej vrstve a pred ďalšou ju poriadne pritlač.',
      'Spoje sú zámerne striedané: nikdy neukladaj dva spoje nad seba.',
      'Nemáš podložku? Poslúži akákoľvek rovná doska rovnakej veľkosti.',
    ],
    pdfFooter: 'Brick Name Builder — postav si akékoľvek meno z kociek',
    pdfDisclaimer: 'LEGO® je ochranná známka spoločnosti LEGO Juris A/S. Brick Name Builder je nezávislý projekt bez spojenia so spoločnosťou The LEGO Group. Čísla dielov sú štandardné design ID na vyhľadanie dielcov.',
    pdfPage: (i, n) => `${i} / ${n}`,
  },
};
export function isLocale(v) {
  return LOCALES.includes(v);
}

/** Same precedence as the static pages: path, ?lang, saved choice, browser. */
export function detectLocale() {
  if (typeof window === 'undefined') return 'en';
  const path = window.location.pathname;
  if (/\/es\.html$/.test(path)) return 'es';
  if (/\/sk\.html$/.test(path)) return 'sk';
  const q = new URLSearchParams(window.location.search).get('lang');
  if (isLocale(q)) return q;
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = navigator.language?.toLowerCase() ?? '';
  if (nav.startsWith('es')) return 'es';
  if (nav.startsWith('sk') || nav.startsWith('cs')) return 'sk';
  return 'en';
}
