// Slovak copy for the static pages.
// Slovak plurals: 1 → nominative singular, 2–4 → nominative plural, 0 / 5+ → genitive plural.
const WORDS = {
  plate: ['platnička', 'platničky', 'platničiek'],
  brick: ['kocka', 'kocky', 'kociek'],
  baseplate: ['podložka', 'podložky', 'podložiek'],
  stud: ['výčnelok', 'výčnelky', 'výčnelkov'],
  layer: ['vrstva', 'vrstvy', 'vrstiev'],
  piece: ['dielik', 'dieliky', 'dielikov'],
  letter: ['písmeno', 'písmená', 'písmen'],
};
const word = (n, key) => WORDS[key][n === 1 ? 0 : n >= 2 && n <= 4 ? 1 : 2];
const COLORS = { red: 'červená', green: 'zelená', blue: 'modrá', yellow: 'žltá' };

export default {
  lang: 'sk',
  ogLocale: 'sk_SK',
  native: 'Slovensky',
  and: 'a',
  decimal: (x, d = 1) => x.toFixed(d).replace('.', ','),
  colors: COLORS,
  word,
  units: (n, key) => `${n} ${word(n, key)}`,
  ui: {
    skip: 'Preskočiť na obsah',
    skipGen: 'Preskočiť na generátor',
    back: 'Späť na generátor',
    updated: 'Aktualizované',
    related: 'Súvisiace stránky',
    privacy: 'Ochrana súkromia',
    faqH: 'Časté otázky',
    otherLangs: 'Iné jazyky',
  },
  disclaimer: (brand) =>
    `LEGO® je ochranná známka spoločnosti LEGO Juris A/S. ${brand} je nezávislý projekt a nie je spojený so spoločnosťou The LEGO Group, ani ním sponzorovaný či schválený. Návrhy sú znázornenia v štýle stavebnicových kociek na tvorivé a vzdelávacie účely.`,

  home: ({ BRAND, P, sizeRows, sample, flatTotal, volTotal, nameLinks, langLinks }) => {
    const faq = [
      ['Môžem z kociek postaviť akékoľvek meno?', 'Áno, ak používa latinské písmená A – Z. Každé písmeno je nakreslené farebným vzorom z kociek.'],
      ['Je to oficiálna aplikácia LEGO?', `Nie. ${BRAND} je nezávislý projekt inšpirovaný stavebnicovými kockami. LEGO® je ochranná známka spoločnosti LEGO Juris A/S a táto stránka nie je spojená so spoločnosťou The LEGO Group ani ňou schválená.`],
      ['Je zoznam dielikov presný?', 'Je to odhad podľa vzoru každého písmena. Ber ho ako pomôcku pri plánovaní skutočnej stavby.'],
      ['Funguje to na mobile?', 'Áno. Rozhranie sa prispôsobí mobilu, tabletu aj počítaču.'],
      ['Je to naozaj zadarmo?', 'Áno. Bez účtu, bez vodoznaku a bez obmedzenia počtu mien. Generátor beží celý v tvojom prehliadači.'],
      ['Koľko kociek potrebujem na meno?', `Závisí to od dĺžky a veľkosti. ${sample} vo veľkosti M potrebuje ${flatTotal} ${word(flatTotal, 'plate')} ako plochá mozaika alebo ${volTotal} ${word(volTotal, 'brick')} ako 3D písmená. Každá stránka mena uvádza vlastné čísla po písmenách.`],
      ['Môžem ho postaviť z kociek, ktoré už mám?', 'Väčšinou áno. Návrhy používajú len štandardné rozmery: platničky široké 1 a 2 výčnelky pre plochú mozaiku a kocky 2×N pre 3D písmená. Farby sú len návrh.'],
      ['Aké znaky môžem použiť?', 'Všetkých 26 písmen A – Z. Číslice a písmená s diakritikou (á, č, š, ž…) zatiaľ nie sú zahrnuté a nechajú prázdne miesto — napíš <em>Lubos</em> namiesto <em>Ľuboš</em>.'],
      ['Sú písmená ploché alebo priestorové?', `Môžeš ich zobraziť ploché na podložke (mozaika zhora) alebo ako <a href="${P.home}?view=volume">priestorové písmená</a> z kociek naukladaných na seba. Pohľad prepneš v generátore.`],
    ];
    return {
      title: 'Generátor mien LEGO — postav si meno z kociek zadarmo',
      description: 'Bezplatný generátor mien z kociek v štýle LEGO: napíš meno, vyber veľkosť S/M/L, pozri si ho v 3D alebo ako plochú mozaiku a získaj zoznam dielikov aj PDF návod. Bez registrácie.',
      faq,
      sections: `<section class="seo-hero" aria-labelledby="seo-intro-title"><h1 id="seo-intro-title">Generátor mien LEGO — postav si meno z kociek zadarmo</h1><p><strong>${BRAND}</strong> je bezplatný generátor mien z kociek v štýle LEGO: napíš akékoľvek meno a uvidíš ho postavené z dielikov, buď ako <a href="${P.home}?view=volume"><strong>stojace 3D písmená</strong></a>, alebo ako <strong>plochú mozaiku</strong> na podložke. Vyber veľkosť (S, M alebo L) a dostaneš živý náhľad aj odhadovaný zoznam dielikov podľa farieb.</p><p>Nič neinštaluješ a nemusíš sa registrovať. Beží v prehliadači, funguje na mobile a každý návrh používa skutočné rozmery dielikov — platničky 1 a 2 výčnelky pre mozaiky a kocky 2×N pre 3D písmená — takže zoznam dielikov môžeš použiť pri skutočnej stavbe. Hodí sa na menovky do izby, oslavy narodenín, darčeky, obrazy aj školské projekty. Dostupné aj v jazykoch: ${langLinks}.</p></section>
<section id="ako-to-funguje" class="seo-section" aria-labelledby="how-title"><h2 id="how-title">Ako to funguje</h2><ol><li><strong>Napíš svoje meno</strong> do poľa generátora.</li><li><strong>Vyber veľkosť</strong>: malú (S), strednú (M) alebo veľkú (L).</li><li><strong>Pozri si náhľad</strong> každého písmena postaveného z farebných dielikov.</li><li><strong>Skontroluj zoznam dielikov</strong> alebo si stiahni návod na stavbu v PDF.</li></ol></section>
<section id="velkosti" class="seo-section" aria-labelledby="sizes-title"><h2 id="sizes-title">Veľkosti S, M a L</h2><p>Veľkosť určuje, aké veľké bude každé písmeno a koľko dielikov spotrebuje. Výčnelok má priemer 8&nbsp;mm a kocka je vysoká 9,6&nbsp;mm, takže čísla sa dajú priamo preniesť na stôl či poličku:</p><table class="seo-table"><caption>Jedno písmeno v každej veľkosti</caption><thead><tr><th scope="col">Veľkosť</th><th scope="col">Ploché písmeno</th><th scope="col">3D písmeno</th><th scope="col">Výška 3D</th></tr></thead><tbody>${sizeRows}</tbody></table><p>Podložku si vyberáš sám: štandardné 16&nbsp;×&nbsp;16, 16&nbsp;×&nbsp;32, 32&nbsp;×&nbsp;32 alebo 48&nbsp;×&nbsp;48 výčnelkov, alebo akúkoľvek vlastnú veľkosť. Meno stojí vždy v jednom rade na tej jednej podložke: krátke je v strede, dlhé siaha od okraja po okraj. V 3D sa musia zmestiť len kocky, ktoré ležia priamo na podložke — horné časti prvého a posledného písmena môžu presahovať cez okraj, ako vodorovná časť písmena T. S veľkosťou <strong>Auto</strong> budú písmená také veľké, ako podložka dovolí. Ak sa meno nezmestí, generátor ti to povie a navrhne kratšie meno, menšie písmená alebo väčšiu podložku.</p></section>
<section id="zoznam-dielikov" class="seo-section" aria-labelledby="inv-title"><h2 id="inv-title">Čo ti povie zoznam dielikov</h2><p>Každý návrh obsahuje aj počet dielikov, nie len obrázok. Zoznam je zoskupený podľa rozmeru a farby; štyri klasické farby — červená, zelená, modrá a žltá — sa priraďujú podľa pevného vzoru, takže rovnaké meno dá vždy rovnakú stavbu.</p><ul><li><strong>Ploché mozaiky</strong> používajú len platničky široké 1 a 2 výčnelky, ktoré sa predávajú aj jednotlivo.</li><li><strong>3D písmená</strong> sú hlboké dva výčnelky, stavajú sa z kociek 2×N a spoje sa v každej vrstve striedajú, aby písmeno stálo samo.</li><li><strong>Oba pohľady</strong> ukazujú celkový počet dielikov a koľko podložiek meno potrebuje.</li></ul><p>Čísla sú odhad podľa vzorov písmen, nie oficiálny zoznam dielov, preto ich ber ako nákupnú pomôcku. Každá <a href="${P.popular}">stránka mena</a> uvádza vlastné čísla. Ako z počtu dielikov spraviť skutočnú stavbu, vysvetľuje <a href="${P.guide}">návod krok za krokom</a>.</p></section>
<section id="pouzitie" class="seo-section" aria-labelledby="uses-title"><h2 id="uses-title">Čo sa z neho stavia</h2><ul><li><strong>Menovky na dvere a do izby</strong> — plochá mozaika je zarovno s podložkou a pekne sa zarámuje.</li><li><strong>Ozdoba na narodeninový stôl</strong> — 3D písmená stoja a čítajú sa z oboch strán.</li><li><strong>Darčeky</strong> — krátke meno vo veľkosti S postavíš za jeden večer.</li><li><strong>Obrazy z kociek</strong> — ploché meno na vlastnej podložke zavesené ako obraz.</li><li><strong>Školské projekty</strong> — mriežka názorne ukáže, ako funguje pixelové písmo.</li><li><strong>Písmená na poličku</strong> — iniciály alebo jedno slovo v 3D.</li></ul></section>
<section id="prezyvky" class="seo-section" aria-labelledby="nick-title"><h2 id="nick-title">Prezývky, používateľské mená a krátke slová</h2><p>Nie je to len na krstné mená. Prezývky, herné mená, iniciály, názov tímu alebo pár krátkych slov fungujú rovnako — napíšeš ich a generátor rozloží písmená a spočíta dieliky. Čím kratšie, tým ľahšie: štyri až päť písmen sa vo veľkosti M zvyčajne zmestí na jednu podložku.</p><p>Abeceda kociek obsahuje 26 písmen A – Z. Číslice a diakritika (á, ä, č, ď, ľ, ň, š, ť, ž…) v nej zatiaľ nie sú, preto nechajú prázdne miesto — napíš <em>Simon</em> namiesto <em>Šimon</em> a meno bude celé.</p></section>
<section id="popularne-mena" class="seo-section" aria-labelledby="pop-title"><h2 id="pop-title">Príklady populárnych mien</h2><p>Prezri si hotové návrhy bežných mien a potom ich otvor v generátore a zmeň veľkosť.</p>${nameLinks}<p><a href="${P.popular}">Všetky populárne mená →</a></p></section>
<section id="faq" class="seo-section" aria-labelledby="faq-title"><h2 id="faq-title">Časté otázky</h2>FAQ_PLACEHOLDER</section>`,
      nav: [`<a href="${P.popular}">Populárne mená z kociek</a>`, `<a href="${P.guide}">Návod: ako postaviť meno z kociek</a>`, `<a href="${P.home}?view=volume">Priestorové písmená z kociek</a>`],
    };
  },

  name: ({ name, vol, st, ot, sizes, list, fmtSize, pct }) => {
    const unit = vol ? 'brick' : 'plate';
    const B = `<strong>${name}</strong>`;
    const n = (k, key) => `${k} ${word(k, key)}`;
    const [topSize, topCount] = st.bySize[0];
    const letters = [...st.perLetter].sort((a, b) => b.count - a.count);
    const most = letters[0];
    const least = letters[letters.length - 1];
    const diff = ot.total - st.total;
    const title = `${name} ${vol ? 'ako stojace 3D písmená z kociek LEGO®' : 'ako plochá mozaika z kociek LEGO®'}`;
    return {
      title,
      desc: `${name} ${vol ? 'ako 3D písmená z kociek' : 'ako plochá mozaika z kociek'}: ${n(st.total, unit)}, podložka ${st.plate} a zoznam dielikov po písmenách.`,
      intro: vol
        ? `Takto vyzerá ${B} ako stojace písmená hlboké dva výčnelky: ${n(st.total, 'brick')} na podložke ${st.plate}. Je to verzia, ktorú si postavíš na poličku.`
        : `Takto vyzerá ${B} ako plochá mozaika zhora: ${n(st.total, 'plate')} na podložke ${st.plate}. Je to verzia, ktorú zarámuješ alebo zavesíš na dvere.`,
      h1: `Ako sa stavia ${name} ${vol ? 'v 3D' : 'ako plochá mozaika'}?`,
      p1: `${B} má ${n(st.perLetter.length, 'letter')} a spotrebuje ${n(st.total, unit)} v ${st.bySize.length} rozmeroch. ${vol ? 'Každé písmeno je stena hlboká dva výčnelky a spoje sa vo vrstvách striedajú.' : 'Mozaika používa len platničky široké 1 a 2 výčnelky, ktoré sa predávajú aj jednotlivo.'}`,
      h2: `Koľko ${vol ? 'kociek' : 'platničiek'} potrebuješ na meno ${name}?`,
      p2: `Stavba mena ${B} potrebuje ${n(st.total, unit)} v ${st.bySize.length} rozmeroch: ${list(st.bySize.map(([d, k]) => `${fmtSize(d)}: ${k} ks`))}. Dieliky ${fmtSize(topSize)} tvoria ${pct(topCount, st.total)} % celku, takže tých si nachystaj viac. Podľa farby: ${list(st.byColor.map(([c, k]) => `${COLORS[c]} ${k}`))}. To isté meno ${vol ? 'ako plochá mozaika' : 'v 3D'} potrebuje ${n(ot.total, 'piece')}, teda o ${Math.abs(diff)} ${diff >= 0 ? 'viac' : 'menej'}.`,
      bySize: 'Dieliky podľa rozmeru',
      sizeCols: ['Rozmer', 'Kusy'],
      h3: `Ktoré písmeno mena ${name} potrebuje najviac dielikov?`,
      p3: `Písmená mena ${B} nestoja rovnako: ${list(st.perLetter.map((l) => `<strong>${l.char}</strong> – ${l.count}`))}. Najdrahšie je <strong>${most.char}</strong> (${most.count}) a najlacnejšie <strong>${least.char}</strong> (${least.count}).`,
      perLetter: 'Dieliky na písmeno',
      h4: `Akú veľkosť zvoliť pre meno ${name}: S, M alebo L?`,
      p4: `Generátor ponúka tri veľkosti a pri mene ${B} je rozdiel veľký: ${list(sizes.map((x) => `${x.s.toUpperCase()} – ${n(x.total, unit)}`))}.`,
      sizeCap: 'Meno v každej veľkosti',
      cols: ['Veľkosť', 'Dieliky', 'Šírka', 'Podložka'],
      h5: `Ako postaviť meno ${name} krok za krokom?`,
      steps: [
        `Otvor generátor s predvyplneným menom ${B} v ${vol ? '3D' : 'plochom'} pohľade.`,
        `Priprav si ${n(st.total, unit)} — väčšina má rozmer ${fmtSize(topSize)}.`,
        `Priprav si podložku ${st.plate}.`,
        vol ? 'Stavaj po vrstvách a striedaj spoje.' : 'Ukladaj písmená po jednom a priebežne kontroluj medzery.',
        'Alebo si v generátore stiahni návod na stavbu v PDF.',
      ],
      otherH: 'Druhý pohľad',
      otherP: vol ? 'Čo keby si ho položil naplocho a zarámoval?' : 'Čo keby si ho postavil na výšku, s písmenami, ktoré majú objem?',
      otherCta: `Pozri ${name} ${vol ? 'ako plochú mozaiku' : 'v 3D'}`,
      moreH: vol ? 'Ďalšie mená v 3D' : 'Ďalšie mená ako mozaika',
      cta: 'Upraviť v generátore',
      nav: ['Ďalšie populárne mená', 'Ako postaviť svoje meno'],
    };
  },

  popular: ({ names, range, P, list }) => ({
    title: 'Populárne mená z kociek LEGO',
    intro: `Galéria populárnych slovenských mien postavených z kociek v štýle LEGO, každé ako plochá mozaika aj ako stojace 3D písmená: ${list(names.slice(0, 3))} a ďalšie. Pozri si každé meno a uprav ho zadarmo.`,
    intro2: 'Každé meno má dve stránky: jednu s plochou mozaikou a druhú s 3D písmenami. Obe vedú do generátora s rovnakým pohľadom.',
    flatH: 'Ako plochá mozaika',
    flatP: 'Pohľad zhora, zarovno s podložkou: verzia na zarámovanie alebo zavesenie.',
    flatBadge: 'Plocho',
    volH: 'Ako 3D písmená',
    volP: 'Stojace písmená hlboké dva výčnelky: verzia, na ktorú sa dá pozerať z každej strany.',
    cmpH: 'Plochá mozaika alebo 3D písmená: čo postaviť?',
    cmpP: `Plochá mozaika je lacnejšia a jednoduchšia: jediná vrstva platničiek. 3D písmená stoja samy a čítajú sa z oboch strán, no pri rovnakom mene vo veľkosti M potrebujú o ${range} viac dielikov.`,
    cmpCap: 'Plochá mozaika verzus 3D písmená',
    cols: ['', 'Plochá mozaika', '3D písmená'],
    cmpRows: [
      ['Dieliky', 'Platničky 1 a 2 výčnelky', 'Kocky 2×N'],
      ['Výška', 'Jedna platnička (3,2 mm)', '7 vrstiev pri S a M (6,7 cm), 14 pri L (13,4 cm)'],
      ['Najlepšie na', 'Zarámovanie, zavesenie na dvere', 'Poličku alebo ozdobu stola'],
      ['Čo je náročné', 'Dodržať medzery medzi písmenami', 'Striedať spoje medzi vrstvami'],
    ],
    perH: 'Dieliky na meno vo veľkosti M',
    perCols: ['Meno', 'Plocho (platničky)', '3D (kocky)'],
    useH: 'Ako používať tieto príklady',
    use: [
      '<strong>Vyber meno</strong> z galérie.',
      '<strong>Vyber pohľad</strong>: mozaiku na stenu alebo 3D písmená na poličku.',
      '<strong>Otvor stránku mena</strong> a pozri si náhľad a odhadovaný zoznam dielikov.',
      '<strong>Uprav ho v generátore</strong>: zmeň text, veľkosť S/M/L alebo podložku.',
    ],
    start: `Začni s <a href="${P.home}">bezplatným generátorom</a> alebo s <a href="${P.guide}">návodom, ako postaviť meno z kociek</a>.`,
    faq: [
      ['Aký je rozdiel medzi plochým a 3D pohľadom?', 'Plochý je mozaika z platničiek zarovno s podložkou, na zavesenie alebo zarámovanie. 3D postaví každé písmeno ako stenu hlbokú dva výčnelky.'],
      ['Môžem zmeniť veľkosť?', 'Áno. Otvor stránku mena a prejdi do generátora, kde vyskúšaš S, M alebo L a prepočítaš zoznam dielikov.'],
      ['Je zoznam dielikov presný?', 'Je to odhad podľa vzoru každého písmena, ale používa len skutočné rozmery dielikov. Ber ho ako pomôcku.'],
      ['Prečo mená bez diakritiky?', 'Abeceda kociek zatiaľ obsahuje len písmená A – Z, preto je napríklad <em>Viktória</em> napísaná ako <em>Viktoria</em>.'],
    ],
    nav: ['Návod na stavbu', 'Bezplatný generátor'],
  }),

  guide: ({ sample, f, v, topShare, topSize, P }) => ({
    title: 'Ako postaviť svoje meno z kociek LEGO®',
    description: 'Návod krok za krokom, ako postaviť meno z kociek: plocho alebo v 3D, koľko dielikov kúpiť, ako striedať spoje a ako meno vystaviť.',
    intro: `<p>Navrhnúť meno na obrazovke trvá minútu. Premeniť ho na niečo, čo vydrží na poličke, je časť plná rozhodnutí — aké dieliky kúpiť, ako zachovať čitateľnosť písmen a ako výsledok vystaviť. O tom je tento návod.</p><p>Ak ešte nemáš návrh, <a href="${P.home}">generátor mien</a> ti dá náhľad aj zoznam dielikov, na ktoré sa tu odkazuje.</p>`,
    sections: [
      ['1. Plochá mozaika alebo stojace písmená?', `<p>Toto je prvé skutočné rozhodnutie a ovplyvní všetko ďalšie. <strong>Plochá mozaika</strong> je jediná vrstva platničiek pri pohľade zhora: dá sa zarámovať, zavesiť na dvere a preniesť v jednom kuse. <strong>Stojace 3D písmená</strong> sú hlboké dva výčnelky a majú niekoľko vrstiev, takže stoja samy a čítajú sa z oboch strán stola.</p><p>Plochá verzia je jednoduchšia a lacnejšia. Stojace písmená potrebujú pri rovnakom mene viac dielikov (${sample} vo veľkosti M: ${f.total} ${word(f.total, 'plate')} oproti ${v.total} ${word(v.total, 'brick')}) a poriadne striedané spoje. Na stenu plocho, na poličku na výšku.</p>`],
      ['2. Spočítaj, koľko dielikov potrebuješ', '<p>Počet dielikov rastie s dĺžkou mena a hlavne s veľkosťou. Neodhaduj ho od oka: <strong>M</strong> alebo <strong>W</strong> stojí oveľa viac ako <strong>I</strong> či <strong>L</strong>, takže dve rovnako dlhé mená sa môžu výrazne líšiť. Generátor aj každá stránka mena uvádzajú čísla po písmenách.</p>'],
      ['3. Čo kúpiť a čo už máš', `<ul><li><strong>Ploché mozaiky</strong> potrebujú platničky široké 1 a 2 výčnelky — väčšinu práce urobia 2×2, 2×4, 2×6, 2×8 a 2×10.</li><li><strong>Stojace písmená</strong> potrebujú kocky 2×N, hlavne 2×2, a na dokončenie úsekov 1×2, 2×3, 2×4 a 2×6.</li><li><strong>Podložky</strong> s rozmerom 32×16 výčnelkov (asi 25,6×12,8 cm). alebo väčšia 32×32 či 48×48 — generátor podľa nej zvolí veľkosť písmen.</li></ul><p>Jeden rozmer jasne prevláda: v mozaike mena ${sample} tvoria platničky ${topSize} až ${topShare} % stavby. Tých si kúp viac — keď ti dôjdu tri písmená pred koncom, stavba sa zastaví.</p>`],
      ['4. Priprav podložku', '<p>Rozlož podložky a pred pritlačením si vyskúšaj polohu písmen. Dodrž medzeru jedného výčnelku medzi písmenami, ktorú ukazuje náhľad: bližšie sa meno zlieva do farebného bloku, ďalej sa prestane čítať ako jedno slovo. Pri 3D písmenách môžu horné časti krajných písmen presahovať cez okraj podložky — to je v poriadku.</p>'],
      ['5. Stavaj písmeno po písmene', `<p>Pracuj vždy na jednom písmene a dokonči ho skôr, než začneš ďalšie. Pri stojacich písmenách <strong>striedaj spoje medzi vrstvami</strong> ako murár: žiadny zvislý spoj by nemal prechádzať cez dve vrstvy za sebou. Práve to odlišuje písmená, ktoré stoja, od tých, ktoré sa prehýbajú.</p><p>Nemusíš to strážiť sám: <a href="${P.home}">generátor stiahne návod na stavbu v PDF</a> so striedanými spojmi a jedným krokom na každú vrstvu.</p>`],
      ['6. Farby a kontrast', '<p>Čitateľnosť robí kontrast s pozadím, nie počet farieb. Na svetlosivej podložke fungujú všetky štyri klasické farby; na zelenej alebo modrej podložke túto farbu vymeň za inú. Farby v generátore sú len návrh — použi, čo máš.</p>'],
      ['7. Upevnenie a vystavenie', '<p>Plochá mozaika sa zmestí do hlbšieho rámu alebo ju zavesíš na lepiace pásky za podložkou. Stojace písmená sa najlepšie cítia na podstavci: ak ich budeš často presúvať, prilep prvú vrstvu k podložke.</p>'],
    ],
    cta: 'Otvoriť generátor',
    nav: ['Populárne mená'],
  }),

  privacy: ({ BRAND }) => ({
    title: 'Ochrana súkromia',
    lastUpdated: 'Naposledy aktualizované',
    sections: [
      ['Kto sme', `<p><strong>${BRAND}</strong> je bezplatný webový nástroj na náhľad mien z písmen v štýle kociek. Je to nezávislý projekt bez spojenia so spoločnosťou The LEGO Group.</p>`],
      ['Aké údaje zbierame', '<p>Na používanie generátora nepotrebuješ účet ani osobné údaje. Stránka neobsahuje analytické ani reklamné skripty. Návrh aj PDF návod sa vytvárajú celé v tvojom prehliadači. Meno, ktoré napíšeš, je však aj v adrese stránky, aby sa dal návrh znova otvoriť alebo zdieľať. Prehliadač môže túto adresu aj s menom poslať službe GitHub Pages, na ktorej stránka beží: napríklad keď stránku obnovíš, otvoríš taký odkaz alebo keď si stránka načítava ďalšie súbory.</p>'],
      ['Čo nerobíme', '<ul><li>Nepredávame osobné údaje.</li><li>Nepoužívame reklamné sledovače.</li><li>Nepoužívame cookies.</li></ul>'],
      ['Lokálne úložisko', '<p>Stránka si môže v prehliadači (<code>localStorage</code>) uložiť zvolený jazyk a voliteľný vlastný text, ktorý napíšeš do návodu, aby tam bol aj nabudúce. Nikdy neopustí tvoje zariadenie a nepoužíva sa na reklamu; tlačidlo Vymazať ho odstráni.</p>'],
      ['Tvoje práva', '<p>Keďže nespracúvame osobné údaje, nie je čo sprístupniť, opraviť ani vymazať. S otázkami otvor issue vo verejnom repozitári projektu.</p>'],
    ],
    nav: ['Generátor mien'],
  }),
};
