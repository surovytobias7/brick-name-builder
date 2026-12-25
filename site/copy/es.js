// Spanish copy for the static pages.
const WORDS = {
  plate: ['placa', 'placas'],
  brick: ['ladrillo', 'ladrillos'],
  baseplate: ['placa base', 'placas base'],
  stud: ['tetón', 'tetones'],
  layer: ['capa', 'capas'],
  piece: ['pieza', 'piezas'],
};
const word = (n, key) => WORDS[key][n === 1 ? 0 : 1];
const COLORS = { red: 'rojo', green: 'verde', blue: 'azul', yellow: 'amarillo' };

export default {
  lang: 'es',
  ogLocale: 'es_ES',
  native: 'Español',
  and: 'y',
  decimal: (x, d = 1) => x.toFixed(d).replace('.', ','),
  colors: COLORS,
  word,
  units: (n, key) => `${n} ${word(n, key)}`,
  ui: {
    skip: 'Saltar al contenido',
    skipGen: 'Saltar al generador',
    back: 'Volver al generador',
    updated: 'Actualizado el',
    related: 'Páginas relacionadas',
    privacy: 'Privacidad',
    faqH: 'Preguntas frecuentes',
    otherLangs: 'Otros idiomas',
  },
  disclaimer: (brand) =>
    `LEGO® es una marca registrada de LEGO Juris A/S. ${brand} es un proyecto independiente y no está asociado, patrocinado ni respaldado por The LEGO Group. Los diseños son representaciones de estilo bloque con fines creativos y educativos.`,

  home: ({ BRAND, P, sizeRows, sample, flatTotal, volTotal, nameLinks, langLinks }) => {
    const faq = [
      ['¿Puedo crear cualquier nombre con bloques?', 'Sí, siempre que use las letras latinas de la A a la Z. Cada letra se dibuja con un patrón de bloques de colores.'],
      ['¿Es una aplicación oficial de LEGO?', `No. ${BRAND} es un proyecto independiente inspirado en los bloques de construcción. LEGO® es una marca de LEGO Juris A/S y este sitio no está afiliado ni respaldado por The LEGO Group.`],
      ['¿El inventario de piezas es exacto?', 'Es una estimación a partir del patrón de cada letra. Úsalo como guía para planificar el montaje real.'],
      ['¿Funciona en el móvil?', 'Sí. La interfaz se adapta a móviles, tabletas y ordenadores.'],
      ['¿Es gratis de verdad?', 'Sí. Sin cuenta, sin marcas de agua y sin límite de nombres. El generador funciona por completo en tu navegador.'],
      ['¿Cuántos bloques necesito para un nombre?', `Depende de la longitud y del tamaño. ${sample} en tamaño M sale a ${flatTotal} placas como mosaico plano o ${volTotal} ladrillos como letras 3D. Cada página de nombre publica sus cifras letra a letra.`],
      ['¿Puedo montarlo con piezas que ya tengo?', 'Normalmente sí. Los diseños solo usan medidas estándar: placas de 1 y 2 tetones de ancho para el mosaico y ladrillos 2×N para las letras 3D. Los colores son una sugerencia.'],
      ['¿Qué caracteres puedo usar?', 'Las 26 letras de la A a la Z. Los números, las tildes y la ñ todavía no están incluidos y dejan un hueco vacío.'],
      ['¿Las letras son planas o tienen altura?', `Puedes verlas planas sobre la placa base (mosaico visto desde arriba) o como <a href="${P.home}?view=volume">letras en volumen</a> con ladrillos apilados. Cambia de vista en el generador.`],
    ];
    return {
      title: 'Generador de nombres LEGO — Crea tu nombre en bloques gratis',
      description: 'Generador gratuito de nombres con bloques estilo LEGO: escribe un nombre, elige tamaño S/M/L, míralo en 3D o como mosaico plano y obtén la lista de piezas. Sin registro.',
      faq,
      sections: `<section class="seo-hero" aria-labelledby="seo-intro-title"><h1 id="seo-intro-title">Generador de nombres LEGO — crea tu nombre en bloques gratis</h1><p><strong>${BRAND}</strong> es un generador gratuito de nombres con bloques estilo LEGO: escribe cualquier nombre y míralo construido con piezas, como <a href="${P.home}?view=volume"><strong>letras 3D de pie</strong></a> o como un <strong>mosaico plano</strong> sobre la placa base. Elige el tamaño (S, M o L) y obtendrás una vista previa en directo y un inventario estimado de piezas por color.</p><p>No hay nada que instalar ni registrarse. Funciona en el navegador y en el móvil, y cada diseño usa medidas de pieza reales — placas de 1 y 2 tetones para los mosaicos y ladrillos 2×N para las letras 3D — así que el inventario sirve para una construcción de verdad. Ideal para carteles de habitación, cumpleaños, regalos, cuadros y proyectos escolares. También disponible en: ${langLinks}.</p></section>
<section id="como-funciona" class="seo-section" aria-labelledby="how-title"><h2 id="how-title">Cómo funciona</h2><ol><li><strong>Escribe tu nombre</strong> en el campo del generador.</li><li><strong>Elige un tamaño</strong>: pequeño (S), mediano (M) o grande (L).</li><li><strong>Revisa la vista previa</strong> de cada letra construida con piezas de colores.</li><li><strong>Consulta el inventario</strong> de piezas necesarias, o descarga las instrucciones en PDF.</li></ol></section>
<section id="tamanos" class="seo-section" aria-labelledby="sizes-title"><h2 id="sizes-title">Tamaños: S, M y L</h2><p>El tamaño decide lo grande que sale cada letra y cuántas piezas cuesta. Un tetón mide 8&nbsp;mm y un ladrillo 9,6&nbsp;mm de alto, así que las cifras se traducen directamente a tu estantería:</p><table class="seo-table"><caption>Una letra en cada tamaño</caption><thead><tr><th scope="col">Tamaño</th><th scope="col">Letra plana</th><th scope="col">Letra 3D</th><th scope="col">Altura 3D</th></tr></thead><tbody>${sizeRows}</tbody></table><p>Tú eliges la placa base: las estándar de 16&nbsp;×&nbsp;16, 16&nbsp;×&nbsp;32, 32&nbsp;×&nbsp;32 o 48&nbsp;×&nbsp;48 tetones, o cualquier tamaño personalizado. El nombre va siempre en una sola fila sobre esa única placa: centrado si es corto y de borde a borde si es largo. En 3D solo tienen que caber los ladrillos apoyados en la placa: la parte superior de la primera y la última letra puede sobresalir del borde, como la barra de una T. Con el tamaño en <strong>Auto</strong> las letras salen tan grandes como la placa permite. Si el nombre no cabe, el generador te lo dice y te propone un nombre más corto, letras más pequeñas o una placa más grande.</p></section>
<section id="inventario" class="seo-section" aria-labelledby="inv-title"><h2 id="inv-title">Qué te dice el inventario de piezas</h2><p>Cada diseño viene con el recuento de lo que hace falta para montarlo. El inventario se agrupa por medida y por color, con los cuatro colores clásicos — rojo, verde, azul y amarillo — asignados con un patrón fijo: el mismo nombre siempre da la misma construcción.</p><ul><li><strong>Mosaicos planos</strong>: solo placas de 1 y 2 tetones de ancho, las que se venden sueltas.</li><li><strong>Letras 3D</strong>: dos tetones de fondo con ladrillos 2×N y juntas alternadas capa a capa, para que cada letra se sostenga sola.</li><li><strong>Ambas vistas</strong> indican el total de piezas y cuántas placas base necesita el nombre.</li></ul><p>Para pasar del recuento a una construcción real, lee la <a href="${P.guide}">guía paso a paso para montar tu nombre</a>.</p></section>
<section id="usos" class="seo-section" aria-labelledby="uses-title"><h2 id="uses-title">Qué se construye con él</h2><ul><li><strong>Carteles de puerta y habitación</strong> — el mosaico plano queda a ras de la placa y se enmarca fácil.</li><li><strong>Centros de mesa de cumpleaños</strong> — las letras 3D se leen desde ambos lados.</li><li><strong>Regalos</strong> — un nombre corto en S se monta en una tarde.</li><li><strong>Cuadros de bloques</strong> — un nombre plano en su propia placa, colgado como un cuadro.</li><li><strong>Proyectos escolares de tipografía</strong> — la cuadrícula hace tangible la idea de fuente pixelada.</li></ul></section>
<section id="apodos" class="seo-section" aria-labelledby="nick-title"><h2 id="nick-title">Apodos, nombres de usuario y palabras cortas</h2><p>No es solo para nombres propios: apodos, gamertags, iniciales, el nombre de un equipo o un par de palabras cortas funcionan igual. Cuanto más corto, más fácil: hasta cuatro o cinco letras suelen caber en una placa en tamaño M.</p><p>El alfabeto cubre las 26 letras de la A a la Z. Los números, las tildes y la ñ aún no están, así que dejan un hueco: escribe <em>Sofia</em> en lugar de <em>Sofía</em> y saldrá completo.</p></section>
<section id="nombres-populares" class="seo-section" aria-labelledby="pop-title"><h2 id="pop-title">Ejemplos de nombres populares</h2><p>Mira diseños ya hechos de nombres comunes y luego ábrelos en el generador para cambiar el tamaño.</p>${nameLinks}<p><a href="${P.popular}">Ver todos los nombres populares →</a></p></section>
<section id="faq" class="seo-section" aria-labelledby="faq-title"><h2 id="faq-title">Preguntas frecuentes</h2>FAQ_PLACEHOLDER</section>`,
      nav: [`<a href="${P.popular}">Nombres LEGO populares</a>`, `<a href="${P.guide}">Guía: cómo montar tu nombre con bloques</a>`, `<a href="${P.home}?view=volume">Letras LEGO en volumen</a>`],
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
    const title = `${name} ${vol ? 'en letras LEGO® 3D de pie' : 'como mosaico plano de bloques LEGO®'}`;
    return {
      title,
      desc: `${name} ${vol ? 'en letras LEGO 3D' : 'como mosaico LEGO plano'}: ${n(st.total, unit)}, una placa base de ${st.plate} y la lista de piezas letra a letra.`,
      intro: vol
        ? `Así queda ${B} con letras de pie de dos tetones de fondo: ${n(st.total, 'brick')} sobre una placa base de ${st.plate}. Es la versión que se pone en una estantería.`
        : `Así queda ${B} como mosaico plano visto desde arriba: ${n(st.total, 'plate')} sobre una placa base de ${st.plate}. Es la versión que se enmarca o se cuelga en la puerta.`,
      h1: `¿Cómo se construye ${name} ${vol ? 'en 3D' : 'como mosaico plano'}?`,
      p1: `${B} tiene ${st.perLetter.length} letras y usa ${n(st.total, unit)} de ${st.bySize.length} medidas. ${vol ? 'Cada letra es un muro de dos tetones de fondo y sus juntas van alternadas capa a capa.' : 'El mosaico solo usa placas de 1 y 2 tetones de ancho, las que se venden sueltas.'}`,
      h2: `¿Cuántos ${vol ? 'ladrillos' : 'placas'} necesitas para ${name}?`.replace('¿Cuántos placas', '¿Cuántas placas'),
      p2: `Montar ${B} lleva ${n(st.total, unit)} en ${st.bySize.length} medidas: ${list(st.bySize.map(([d, k]) => `${k} de ${fmtSize(d)}`))}. Las de ${fmtSize(topSize)} son el ${pct(topCount, st.total)}% del total, así que son las que conviene tener de sobra. Por color: ${list(st.byColor.map(([c, k]) => `${k} ${COLORS[c]}`))}. El mismo nombre ${vol ? 'en plano' : 'en 3D'} usa ${ot.total} piezas, ${Math.abs(diff)} ${diff >= 0 ? 'más' : 'menos'}.`,
      bySize: 'Piezas por medida',
      sizeCols: ['Medida', 'Unidades'],
      h3: `¿Qué letra de ${name} lleva más piezas?`,
      p3: `Las letras de ${B} no cuestan lo mismo: ${list(st.perLetter.map((l) => `<strong>${l.char}</strong> con ${l.count}`))}. La más cara es <strong>${most.char}</strong> (${most.count}) y la más barata <strong>${least.char}</strong> (${least.count}).`,
      perLetter: 'Piezas por letra',
      h4: `¿Qué tamaño elegir para ${name}: S, M o L?`,
      p4: `El generador ofrece tres tamaños y para ${B} la diferencia es grande: ${list(sizes.map((x) => `${n(x.total, unit)} en ${x.s.toUpperCase()}`))}.`,
      sizeCap: 'El nombre en cada tamaño',
      cols: ['Tamaño', 'Piezas', 'Ancho', 'Placa base'],
      h5: `¿Cómo montar ${name} paso a paso?`,
      steps: [
        `Abre el generador con ${B} ya escrito, en la vista ${vol ? '3D' : 'plana'}.`,
        `Reúne ${vol ? 'los' : 'las'} ${n(st.total, unit)}; la mayoría son de ${fmtSize(topSize)}.`,
        `Prepara una placa base de ${st.plate}.`,
        vol ? 'Monta capa a capa y alterna las juntas.' : 'Coloca letra a letra y comprueba la separación.',
        'O descarga las instrucciones en PDF desde el generador.',
      ],
      otherH: 'La otra vista',
      otherP: vol ? '¿Y si lo quieres plano, para enmarcar?' : '¿Y si lo pones de pie, con letras que tengan volumen?',
      otherCta: `Ver ${name} ${vol ? 'en plano' : 'en 3D'}`,
      moreH: vol ? 'Más nombres en 3D' : 'Más nombres en mosaico',
      cta: 'Personalizar en el generador',
      nav: ['Más nombres populares', 'Cómo montar tu nombre'],
    };
  },

  popular: ({ names, range, P, list }) => ({
    title: 'Nombres LEGO populares en letras de bloques',
    intro: `Galería de nombres populares construidos con bloques estilo LEGO, cada uno como mosaico plano y como letras 3D de pie: ${list(names.slice(0, 3))} y más. Mira cada nombre y personalízalo gratis.`,
    intro2: 'Cada nombre tiene dos páginas: una con el mosaico plano y otra con las letras 3D. Las dos enlazan al generador con esa misma vista abierta.',
    flatH: 'Como mosaico plano',
    flatP: 'Visto desde arriba, a ras de la placa base: la versión que se enmarca o se cuelga.',
    flatBadge: 'Plano',
    volH: 'En letras 3D',
    volP: 'Letras de pie de dos tetones de fondo: la versión que se mira desde cualquier ángulo.',
    cmpH: 'Mosaico plano o letras 3D: ¿cuál construir?',
    cmpP: `El mosaico plano es más barato y fácil: una sola capa de placas. Las letras 3D se sostienen solas y se leen desde ambos lados, pero para el mismo nombre en tamaño M usan entre un ${range} más de piezas.`,
    cmpCap: 'Mosaico plano vs letras 3D',
    cols: ['', 'Mosaico plano', 'Letras 3D'],
    cmpRows: [
      ['Piezas', 'Placas de 1 y 2 tetones', 'Ladrillos 2×N'],
      ['Altura', 'Una placa (3,2 mm)', '7 capas en S y M (6,7 cm), 14 en L (13,4 cm)'],
      ['Ideal para', 'Enmarcar o colgar en la puerta', 'Una estantería o un centro de mesa'],
      ['Lo difícil', 'Mantener la separación entre letras', 'Alternar las juntas entre capas'],
    ],
    perH: 'Piezas por nombre en tamaño M',
    perCols: ['Nombre', 'Plano (placas)', '3D (ladrillos)'],
    useH: 'Cómo usar estos ejemplos',
    use: [
      '<strong>Elige un nombre</strong> de la galería.',
      '<strong>Elige una vista</strong>: mosaico para la pared o letras 3D para la estantería.',
      '<strong>Abre la página del nombre</strong> para ver la vista previa y el inventario estimado.',
      '<strong>Personaliza en el generador</strong>: cambia el texto, el tamaño S/M/L o la placa base.',
    ],
    start: `Empieza con el <a href="${P.home}">generador gratuito</a> o con la <a href="${P.guide}">guía para montar tu nombre</a>.`,
    faq: [
      ['¿Qué diferencia hay entre la vista plana y la 3D?', 'La plana es un mosaico de placas a ras de la placa base, para colgar o enmarcar. La 3D levanta cada letra como un muro de dos tetones de fondo.'],
      ['¿Puedo cambiar el tamaño?', 'Sí. Abre la página del nombre y salta al generador para probar S, M o L y recalcular el inventario.'],
      ['¿El inventario es exacto?', 'Es una estimación a partir del patrón de cada letra, pero solo usa medidas de pieza reales. Úsalo como guía.'],
      ['¿Hay otros idiomas?', 'Sí: mira los enlaces de idioma al final de esta página.'],
    ],
    nav: ['Guía de montaje', 'Generador gratuito'],
  }),

  guide: ({ sample, f, v, topShare, topSize, P }) => ({
    title: 'Cómo montar tu nombre con bloques LEGO®',
    description: 'Guía paso a paso para montar tu nombre con bloques: plano o 3D, cuántas piezas comprar, cómo alternar juntas y cómo exhibirlo.',
    intro: `<p>Diseñar un nombre en pantalla lleva un minuto. Convertirlo en algo que aguante en una estantería es la parte con decisiones: qué piezas comprar, cómo mantener las letras legibles y cómo exhibirlo. De eso trata esta guía.</p><p>Si aún no tienes el diseño, el <a href="${P.home}">generador de nombres</a> te da la vista previa y el inventario que se mencionan aquí.</p>`,
    sections: [
      ['1. ¿Mosaico plano o letras de pie?', `<p>Es la primera decisión y lo cambia todo. Un <strong>mosaico plano</strong> es una sola capa de placas vista desde arriba: se enmarca, se cuelga en la puerta y se transporta sin deshacerse. Las <strong>letras 3D</strong> tienen dos tetones de fondo y varias capas de alto, así que se sostienen solas y se leen desde ambos lados de la mesa.</p><p>El plano es más fácil y barato. Las letras de pie cuestan más piezas para el mismo nombre (${sample} en M: ${f.total} placas frente a ${v.total} ladrillos) y necesitan juntas alternadas. Si va a la pared, plano; si va a una estantería, de pie.</p>`],
      ['2. Calcula cuántas piezas necesitas', '<p>El número de piezas crece con la longitud del nombre y, sobre todo, con el tamaño. No lo estimes a ojo: una <strong>M</strong> o una <strong>W</strong> cuesta bastante más que una <strong>I</strong> o una <strong>L</strong>, así que dos nombres de la misma longitud pueden diferir mucho. El generador y cada página de nombre te dan la cifra letra a letra.</p>'],
      ['3. Qué comprar y qué ya tienes', `<ul><li><strong>Mosaicos planos</strong>: placas de 1 y 2 tetones de ancho — 2×2, 2×4, 2×6, 2×8 y 2×10 hacen casi todo el trabajo.</li><li><strong>Letras de pie</strong>: ladrillos 2×N, sobre todo 2×2, con 1×2, 2×3, 2×4 y 2×6 para cerrar los tramos.</li><li><strong>Placas base</strong> de 32×16 tetones (unos 25,6×12,8 cm). o una mayor de 32×32 o 48×48: el generador elige el tamaño de letra que cabe.</li></ul><p>Una medida domina: en el mosaico de ${sample}, las ${topSize} son el ${topShare}% del total. Compra esas de sobra.</p>`],
      ['4. Prepara la placa base', '<p>Coloca las placas base y prueba la posición de las letras antes de apretar nada. Deja el hueco de un tetón entre letras que muestra la vista previa: más junto se convierte en un bloque de color; más separado deja de leerse como una palabra. En las letras 3D, la parte superior de las letras de los extremos puede sobresalir del borde de la placa: es normal.</p>'],
      ['5. Monta letra a letra', `<p>Trabaja una letra cada vez y termínala antes de empezar la siguiente. En las letras de pie, <strong>alterna las juntas entre capas</strong> como un albañil: ninguna unión vertical debe atravesar dos capas seguidas. Es lo que separa las letras que se sostienen de las que se doblan.</p><p>No tienes que controlarlo tú: el <a href="${P.home}">generador descarga instrucciones en PDF</a> con las juntas ya alternadas y un paso por capa.</p>`],
      ['6. Color y contraste', '<p>La legibilidad viene del contraste con el fondo, no de la cantidad de colores. Sobre una placa gris claro funcionan los cuatro colores clásicos; sobre una placa verde o azul, cambia ese color por otro. Los colores del generador son una sugerencia: cámbialos por los que tengas.</p>'],
      ['7. Monta y exhibe', '<p>Un mosaico plano cabe en un marco profundo o se cuelga con tiras adhesivas detrás de la placa base. Las letras de pie aguantan mejor sobre una base: si las vas a mover a menudo, pega con cuidado la primera capa a la placa.</p>'],
    ],
    cta: 'Abrir el generador',
    nav: ['Nombres populares'],
  }),

  privacy: ({ BRAND }) => ({
    title: 'Política de privacidad',
    lastUpdated: 'Última actualización',
    sections: [
      ['Quiénes somos', `<p><strong>${BRAND}</strong> es una herramienta web gratuita para previsualizar nombres con letras de estilo bloque. Es un proyecto independiente sin relación con The LEGO Group.</p>`],
      ['Qué datos recogemos', '<p>No pedimos cuenta ni datos personales para usar el generador. El sitio no incluye scripts de analítica ni de publicidad. El diseño y el PDF de instrucciones se generan por completo en tu navegador. El nombre que escribes también se guarda en la dirección de la página, para que puedas volver a abrir o compartir tu diseño. Tu navegador puede enviar esa dirección, con el nombre incluido, a GitHub Pages, donde se aloja este sitio: por ejemplo, al recargar la página, al abrir un enlace así o cuando la página carga más archivos.</p>'],
      ['Qué no hacemos', '<ul><li>No vendemos datos personales.</li><li>No usamos rastreadores publicitarios.</li><li>No usamos cookies.</li></ul>'],
      ['Almacenamiento local', '<p>El sitio puede guardar tu idioma preferido en el navegador (<code>localStorage</code>) para recordarlo, y el texto propio opcional que escribas para el cuadernillo de instrucciones, para que siga ahí la próxima vez. Nunca sale de tu dispositivo ni se usa para publicidad; el botón Borrar lo elimina.</p>'],
      ['Tus derechos', '<p>Como no tratamos datos personales, no hay nada que consultar, rectificar o borrar. Si tienes dudas, abre una incidencia en el repositorio público del proyecto.</p>'],
    ],
    nav: ['Generador de nombres'],
  }),
};
