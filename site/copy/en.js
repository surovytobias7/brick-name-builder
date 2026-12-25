// English copy for the static pages.
const WORDS = {
  plate: ['plate', 'plates'],
  brick: ['brick', 'bricks'],
  baseplate: ['baseplate', 'baseplates'],
  stud: ['stud', 'studs'],
  layer: ['layer', 'layers'],
  piece: ['piece', 'pieces'],
};
const word = (n, key) => WORDS[key][n === 1 ? 0 : 1];

export default {
  lang: 'en',
  ogLocale: 'en_US',
  native: 'English',
  and: 'and',
  decimal: (x, d = 1) => x.toFixed(d),
  colors: { red: 'red', green: 'green', blue: 'blue', yellow: 'yellow' },
  word,
  units: (n, key) => `${n} ${word(n, key)}`,
  ui: {
    skip: 'Skip to content',
    skipGen: 'Skip to generator',
    back: 'Back to generator',
    updated: 'Updated',
    related: 'Related pages',
    privacy: 'Privacy',
    faqH: 'FAQ',
    otherLangs: 'Other languages',
  },
  disclaimer: (brand) =>
    `LEGO® is a trademark of LEGO Juris A/S. ${brand} is an independent project and is not associated with, sponsored or endorsed by The LEGO Group. Designs are brick-style representations for creative and educational purposes.`,

  home: ({ BRAND, P, sizeRows, sample, flatTotal, volTotal, nameLinks, langLinks }) => {
    const faq = [
      ['Can I create any name with bricks?', 'Yes, as long as it uses the Latin letters A–Z. Each letter is drawn with a colourful brick pattern.'],
      ['Is this an official LEGO app?', `No. ${BRAND} is an independent project inspired by construction bricks. LEGO® is a trademark of LEGO Juris A/S and this site is not affiliated with or endorsed by The LEGO Group.`],
      ['Is the piece inventory exact?', 'It is an estimate based on each letter pattern. Use it as a guide when planning a physical build.'],
      ['Does it work on mobile?', 'Yes. The interface adapts to phones, tablets and desktops.'],
      ['Is it really free?', 'Yes. No account, no watermark and no limit on how many names you design. The generator runs entirely in your browser.'],
      ['How many bricks do I need for a name?', `It depends on the length and the size. ${sample} at size M takes ${flatTotal} plates as a flat mosaic or ${volTotal} bricks as 3D letters. Every name page publishes its own figures, letter by letter.`],
      ['Can I build it with bricks I already own?', 'Usually, yes. The layouts only use standard sizes: 1- and 2-stud-wide plates for flat mosaics and 2×N bricks for 3D letters. Colours are only a suggestion.'],
      ['Which characters can I use?', 'The 26 letters A–Z. Digits, accented characters and ñ are not included yet and leave an empty slot.'],
      ['Are the letters flat or built up in height?', `You can show them flat on the baseplate (a top-down mosaic) or as <a href="${P.home}?view=volume">volume letters</a> with bricks stacked in height. Switch views in the generator.`],
    ];
    return {
      title: 'LEGO Name Generator — Build Your Name in Bricks for Free',
      description: 'Free LEGO-style name generator: type any name, pick S/M/L size, see it in 3D or as a flat mosaic and get a piece inventory plus PDF instructions. No sign-up.',
      faq,
      sections: `<section class="seo-hero" aria-labelledby="seo-intro-title"><h1 id="seo-intro-title">LEGO Name Generator — Build Your Name in Bricks for Free</h1><p><strong>${BRAND}</strong> is a free LEGO-style name generator: type any name and see it built from brick-style pieces, either as <a href="${P.home}?view=volume"><strong>3D standing letters</strong></a> or as a <strong>flat mosaic</strong> on a baseplate. Choose a piece size (S, M or L) and you get a live preview plus an estimated piece inventory broken down by colour.</p><p>There is nothing to install and no sign-up. It runs in the browser, works on phones, and every design uses real piece sizes — 1- and 2-stud plates for flat mosaics, 2×N bricks for 3D letters — so the inventory is something you can take to an actual build. Great for room signs, birthday decorations, gifts, framed mosaics and school projects. Also available in: ${langLinks}.</p></section>
<section id="how-it-works" class="seo-section" aria-labelledby="how-it-works-title"><h2 id="how-it-works-title">How it works</h2><ol><li><strong>Type your name</strong> in the generator field above.</li><li><strong>Pick a brick size</strong>: small (S), medium (M) or large (L).</li><li><strong>Check the preview</strong> of each letter built from coloured pieces.</li><li><strong>Read the inventory</strong> of pieces you need, or download step-by-step PDF instructions.</li></ol></section>
<section id="sizes" class="seo-section" aria-labelledby="sizes-title"><h2 id="sizes-title">Brick sizes: S, M and L</h2><p>The size decides how big each letter comes out and how many pieces it costs. A stud is 8&nbsp;mm across and a brick is 9.6&nbsp;mm tall, so the numbers translate straight to a real desk or shelf:</p><table class="seo-table"><caption>One letter at each size</caption><thead><tr><th scope="col">Size</th><th scope="col">Flat letter</th><th scope="col">3D letter</th><th scope="col">3D height</th></tr></thead><tbody>${sizeRows}</tbody></table><p>You choose the baseplate: the standard 16&nbsp;×&nbsp;16, 16&nbsp;×&nbsp;32, 32&nbsp;×&nbsp;32 or 48&nbsp;×&nbsp;48 studs, or any custom size. The name always stands in one row on that one baseplate: centred when it is short, spread from edge to edge when it is long. In 3D only the bricks that sit on the baseplate have to fit — the tops of the first and last letters may overhang the edge, like the bar of a T. With the size on <strong>Auto</strong> the letters come out as large as the baseplate allows. If the name doesn't fit, the generator says so and suggests a shorter name, smaller letters or a bigger baseplate.</p></section>
<section id="inventory" class="seo-section" aria-labelledby="inventory-title"><h2 id="inventory-title">What the piece inventory tells you</h2><p>Every design comes with a count of what it takes to build it, not just a picture. The inventory is grouped by piece size and colour, using four classic colours — red, green, blue and yellow — assigned by a fixed pattern, so the same name always gives the same build.</p><ul><li><strong>Flat mosaics</strong> use only 1- and 2-stud-wide plates, the sizes sold loose.</li><li><strong>3D letters</strong> are two studs deep and use 2×N bricks with the joints staggered layer by layer, so each letter stands on its own.</li><li><strong>Both views</strong> report the total piece count and how many baseplates the name needs.</li></ul><p>The counts are an estimate from the letter patterns, not an official parts list, so treat them as a shopping guide. Each <a href="${P.popular}">name page</a> publishes its own figures. To turn the count into a real build, read the <a href="${P.guide}">step-by-step guide to building your name</a>.</p></section>
<section id="uses" class="seo-section" aria-labelledby="uses-title"><h2 id="uses-title">What people build with it</h2><p>The same name works out differently depending on what it is for (the <a href="${P.guide}">build guide</a> covers mounting and display):</p><ul><li><strong>Room signs and door plaques</strong> — a flat mosaic sits flush with the plate and frames cleanly.</li><li><strong>Birthday centrepieces</strong> — 3D letters stand up and read from both sides of the table.</li><li><strong>Gifts</strong> — a short name at S is a one-evening build.</li><li><strong>Framed brick art</strong> — a flat name on its own baseplate, hung like a picture.</li><li><strong>School typography projects</strong> — the grid makes pixel-font ideas concrete.</li><li><strong>Shelf letters</strong> — initials or one word in 3D on a bookshelf.</li></ul></section>
<section id="nicknames" class="seo-section" aria-labelledby="nicknames-title"><h2 id="nicknames-title">Nicknames, usernames and short words</h2><p>It isn't only for first names. Nicknames, gamer tags, initials, a team name or a couple of short words all work the same way — type it, and the generator lays out the letters and counts the pieces. Shorter is easier: up to four or five letters usually fit on one baseplate at M.</p><p>The brick alphabet covers the 26 letters A–Z. Digits, accented characters and ñ aren't part of it yet, so they leave an empty slot — write <em>Sofia</em> rather than <em>Sofía</em> and it comes out complete.</p></section>
<section id="popular-names" class="seo-section" aria-labelledby="popular-names-title"><h2 id="popular-names-title">Popular name examples</h2><p>Browse ready-made designs for common names, then open them in the generator to change the size.</p>${nameLinks}<p><a href="${P.popular}">See all popular names →</a></p></section>
<section id="faq" class="seo-section" aria-labelledby="faq-title"><h2 id="faq-title">FAQ</h2>FAQ_PLACEHOLDER</section>`,
      nav: [`<a href="${P.popular}">Popular LEGO name examples</a>`, `<a href="${P.guide}">Guide: how to build your name with bricks</a>`, `<a href="${P.home}?view=volume">Volume LEGO letters</a>`],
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
    const title = `${name} ${vol ? 'as 3D standing LEGO® letters' : 'as a flat LEGO® brick mosaic'}`;
    return {
      title,
      desc: `${name} ${vol ? 'as 3D LEGO-style letters' : 'as a flat LEGO-style mosaic'}: ${n(st.total, unit)}, a ${st.plate} baseplate and the piece list letter by letter.`,
      intro: vol
        ? `This is ${B} as standing letters two studs deep: ${n(st.total, 'brick')} on a ${st.plate} baseplate. It's the version you put on a shelf.`
        : `This is ${B} as a flat mosaic seen from above: ${n(st.total, 'plate')} on a ${st.plate} baseplate. It's the version you frame or hang on a door.`,
      h1: `How is ${name} built ${vol ? 'in 3D' : 'as a flat mosaic'}?`,
      p1: `${B} has ${st.perLetter.length} letters and takes ${n(st.total, unit)} in ${st.bySize.length} sizes. ${vol ? 'Each letter is a wall two studs deep with its joints staggered layer by layer.' : 'The mosaic only uses 1- and 2-stud-wide plates, the ones sold loose.'}`,
      h2: `How many ${word(2, unit)} do you need for ${name}?`,
      p2: `Building ${B} takes ${n(st.total, unit)} in ${st.bySize.length} sizes: ${list(st.bySize.map(([d, k]) => `${k} of ${fmtSize(d)}`))}. The ${fmtSize(topSize)} ones are ${pct(topCount, st.total)}% of the total, so those are the ones to keep spare. By colour that is ${list(st.byColor.map(([c, k]) => `${k} ${{ red: 'red', green: 'green', blue: 'blue', yellow: 'yellow' }[c]}`))}. The same name ${vol ? 'as a flat mosaic' : 'in 3D'} takes ${ot.total} pieces, ${Math.abs(diff)} ${diff >= 0 ? 'more' : 'fewer'}.`,
      bySize: 'Pieces by size',
      sizeCols: ['Size', 'Units'],
      h3: `Which letter of ${name} takes the most ${word(2, unit)}?`,
      p3: `The letters of ${B} don't cost the same: ${list(st.perLetter.map((l) => `<strong>${l.char}</strong> with ${l.count}`))}. <strong>${most.char}</strong> is the priciest at ${most.count} and <strong>${least.char}</strong> the cheapest at ${least.count}.`,
      perLetter: 'Pieces per letter',
      h4: `What size should you build ${name} at: S, M or L?`,
      p4: `The generator offers three sizes, and for ${B} the gap is wide: ${list(sizes.map((x) => `${n(x.total, unit)} at ${x.s.toUpperCase()}`))}.`,
      sizeCap: 'The name at each size',
      cols: ['Size', 'Pieces', 'Width', 'Baseplate'],
      h5: `How do you build ${name}, step by step?`,
      steps: [
        `Open the generator with ${B} pre-filled, in the ${vol ? '3D' : 'flat'} view.`,
        `Gather the ${n(st.total, unit)} — most of them are ${fmtSize(topSize)}.`,
        `Get a ${st.plate} baseplate.`,
        vol ? 'Build one layer at a time and stagger the joints.' : 'Place the letters one by one and check the spacing as you go.',
        'Or download the PDF instructions from the generator.',
      ],
      otherH: 'The other view',
      otherP: vol ? 'What if you laid it flat instead, ready to frame?' : 'What if you stood it up instead, with letters that have real volume?',
      otherCta: `See ${name} ${vol ? 'as a flat mosaic' : 'in 3D'}`,
      moreH: vol ? 'More names in 3D' : 'More names as flat mosaics',
      cta: 'Customize in the generator',
      nav: ['More popular names', 'How to build your name'],
    };
  },

  popular: ({ names, range, P, list }) => ({
    title: 'Popular LEGO names in brick letters',
    intro: `Gallery of popular names built from LEGO-style bricks, each one as a flat mosaic and as 3D standing letters: ${list(names.slice(0, 3))} and more. Preview each name, then customize it free.`,
    intro2: 'Every name has two pages: one with the flat mosaic and one with the 3D letters. Both link into the generator with that same view already open.',
    flatH: 'As a flat mosaic',
    flatP: 'Seen from above, flush with the baseplate: the version you frame or hang.',
    flatBadge: 'Flat',
    volH: 'As 3D letters',
    volP: 'Standing letters two studs deep: the version you look at from any angle.',
    cmpH: 'Flat mosaic or 3D letters: which should you build?',
    cmpP: `A flat mosaic is cheaper and easier: a single layer of plates. 3D letters stand on their own and read from both sides, but for the same name at size M they take ${range} more pieces.`,
    cmpCap: 'Flat mosaic vs 3D letters',
    cols: ['', 'Flat mosaic', '3D letters'],
    cmpRows: [
      ['Pieces', '1- and 2-stud plates', '2×N bricks'],
      ['Height', 'One plate (3.2 mm)', '7 layers at S and M (6.7 cm), 14 at L (13.4 cm)'],
      ['Best for', 'Framing, hanging on a door', 'A shelf or a table centrepiece'],
      ['The hard part', 'Keeping the gap between letters', 'Staggering the joints between layers'],
    ],
    perH: 'Pieces per name at size M',
    perCols: ['Name', 'Flat (plates)', '3D (bricks)'],
    useH: 'How to use these examples',
    use: [
      '<strong>Pick a name</strong> from the gallery.',
      '<strong>Pick a view</strong>: a flat mosaic for the wall or 3D letters for a shelf.',
      '<strong>Open the name page</strong> to see the preview and an estimated piece inventory.',
      '<strong>Customize in the generator</strong>: change the text, S/M/L size or baseplate and recalculate.',
    ],
    start: `Start with the <a href="${P.home}">free LEGO name generator</a> or the <a href="${P.guide}">guide to building your name with bricks</a>.`,
    faq: [
      ['What is the difference between the flat and the 3D view?', 'The flat one is a plate mosaic flush with the baseplate, made to hang or frame. The 3D one stands every letter up as a wall two studs deep.'],
      ['Can I change the size?', 'Yes. Open a name page, then jump into the generator to try S, M or L and recalculate the inventory.'],
      ['Is the inventory exact?', 'It is an estimate based on each letter pattern, but it only uses real piece sizes. Use it as a planning guide.'],
      ['Is it available in other languages?', 'Yes — see the language links at the bottom of this page.'],
    ],
    nav: ['Build guide', 'Free generator'],
  }),

  guide: ({ sample, f, v, topShare, topSize, P }) => ({
    title: 'How to build your name with LEGO® bricks',
    description: 'Step-by-step guide to building your name with bricks: flat or 3D, how many pieces to buy, staggering joints and displaying it.',
    intro: `<p>Designing a name on screen takes a minute. Turning it into something that survives on a shelf is the part with the decisions in it — which pieces to buy, how to keep the letters readable, how to display it. That's what this guide covers.</p><p>If you haven't made the design yet, the <a href="${P.home}">name generator</a> gives you the preview and piece inventory this guide refers to.</p>`,
    sections: [
      ['1. Flat mosaic or standing letters?', `<p>This is the first real decision, and it changes everything after it. A <strong>flat mosaic</strong> is a single layer of plates seen from above: it frames cleanly, hangs on a door and travels in one piece. <strong>Standing 3D letters</strong> are two studs deep and several layers tall, so they hold themselves up and read from both sides of a table.</p><p>Flat is easier and cheaper. Standing letters cost more pieces for the same name (${sample} at M: ${f.total} plates against ${v.total} bricks) and need properly staggered joints. If it's going on a wall, go flat; if it's going on a shelf, go standing.</p>`],
      ['2. Work out how many pieces you need', '<p>Piece count grows with the length of the name and, sharply, with the size you pick. Don\'t estimate by eye: an <strong>M</strong> or a <strong>W</strong> costs far more than an <strong>I</strong> or an <strong>L</strong>, so two names of the same length can differ a lot. The generator and every name page give the figure letter by letter.</p>'],
      ['3. What to buy, and what you already have', `<ul><li><strong>Flat mosaics</strong> need plates 1 and 2 studs wide — 2×2, 2×4, 2×6, 2×8 and 2×10 do most of the work.</li><li><strong>Standing letters</strong> need 2×N bricks, mostly 2×2, with 1×2, 2×3, 2×4 and 2×6 closing the runs.</li><li><strong>Baseplates</strong> of 32×16 studs (about 25.6×12.8 cm). or a bigger 32×32 or 48×48 one — the generator picks the letter size to fit.</li></ul><p>One size dominates: in the ${sample} mosaic the ${topSize} plates are ${topShare}% of the build. Buy those spare — running out with three letters to go is the classic way to stall.</p>`],
      ['4. Prepare the baseplate', '<p>Lay out the baseplates and dry-fit the letter positions before pressing anything down. Keep the one-stud gap between letters that the preview shows: any closer and the name turns into a block of colour, any wider and it stops reading as one word. For 3D letters, the tops of the end letters may overhang the baseplate edge — that is expected.</p>'],
      ['5. Build letter by letter', `<p>Work one letter at a time and finish it before starting the next. For standing letters, <strong>stagger the joints between layers</strong> the way a bricklayer does: no vertical seam should run through two layers in a row. That single habit separates letters that stand from letters that sag.</p><p>You don't have to track it yourself: the <a href="${P.home}">generator downloads PDF building instructions</a> for your name with the joints already staggered and one step per layer.</p>`],
      ['6. Colour and contrast', "<p>Readability comes from contrast with the background, not from the number of colours. On a light grey baseplate the four classic colours all work; on a green or blue baseplate, swap that colour for another. The generator's colours are only a suggestion — use whatever you have.</p>"],
      ['7. Mount and display', '<p>A flat mosaic fits in a deep picture frame or hangs from adhesive strips behind the baseplate. Standing letters are happiest on a base: if they will be moved often, glue the first layer to the plate.</p>'],
    ],
    cta: 'Open the generator',
    nav: ['Popular names'],
  }),

  privacy: ({ BRAND }) => ({
    title: 'Privacy Policy',
    lastUpdated: 'Last updated',
    sections: [
      ['Who we are', `<p><strong>${BRAND}</strong> is a free web tool to preview names with brick-style letters. It is an independent project and is not affiliated with The LEGO Group.</p>`],
      ['What data we collect', '<p>We do not ask you to create an account or provide personal details to use the generator. The site ships no analytics or advertising scripts. The design and the PDF instructions are generated entirely in your browser. The name you type is also kept in the page address, so you can reopen or share your design. Your browser can send that address, including the name, to GitHub Pages, which hosts this site: for example when you reload the page, open such a link or the page loads more of its files.</p>'],
      ['What we do not do', '<ul><li>We do not sell personal data.</li><li>We do not use advertising trackers.</li><li>We do not use cookies.</li></ul>'],
      ['Local storage', '<p>The site may store your language preference in the browser (<code>localStorage</code>) so your chosen language is remembered, and the optional custom text you write for the instruction booklet so it is there next time. It never leaves your device and is never used for advertising; the Clear button removes it.</p>'],
      ['Your rights', "<p>Because we do not process personal data there is nothing to access, correct or delete. For questions, open an issue on the project's public repository.</p>"],
    ],
    nav: ['Name generator'],
  }),
};
