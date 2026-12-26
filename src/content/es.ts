import { hero, plan, pillars, portalTeaser, statement, why } from './site';

/**
 * Spanish wording supplied by the client (home page review, Dec 2026). When the visitor picks ES, these texts replace the
 * automatic (Google) translation, exactly like content/ar.ts and content/ur.ts. Everything else is still translated automatically.
 * Keys are the English texts (imported from site.ts so they cannot get out of sync).
 *
 * The client's text had a few typing slips (missing accents, "global de basado", "selecciona" next to "su"); they are written
 * here in correct Spanish, keeping the client's wording and the formal "usted" form.
 */
export const ES: Record<string, string> = {
  // hero: "hito" -> "etapa"
  [hero.subtitle]:
    'Únete a inversores que siguen cada etapa, informe y pago en un único lugar seguro. Invierte online en minutos y realiza un seguimiento de todo en tu portal privado.',

  // statement under the hero
  [statement.before]: 'Somos un ',
  [statement.highlight]: 'proyecto de inversión global',
  [statement.after]:
    ' basado en la transparencia de los informes, la seguridad en los pagos y el crecimiento a largo plazo, ofreciendo a cada inversor una visión clara de dónde se invierte su capital.',

  // investment journey
  [plan.title]: 'Su proceso de inversión',
  [plan.intro]: 'Un proceso compuesto por tres sencillos pasos, diseñados para brindarle seguridad desde el primer pago y en cada actualización futura.',
  [plan.steps[0].title]: 'Invierta de forma segura',
  [plan.steps[0].text]: 'Elija el monto y el plan de inversión, confirme los términos legales y seleccione su método de pago. Sin papeleo ni esperas.',
  [plan.steps[1].title]: 'Mantenga el control de su inversión',
  [plan.steps[1].text]: 'Su portal privado de inversionista se crea automáticamente al registrarse. Allí encontrará el resumen de su inversión, el historial de pagos y el acuerdo firmado.',
  [plan.steps[2].title]: 'Manténgase informado sobre el crecimiento de su inversión',
  [plan.steps[2].text]: 'Reciba directamente en su portal privado las actualizaciones del proyecto, los informes trimestrales y los documentos, tan pronto como estén disponibles.',

  // three pillars (titles are in ES_PILLAR below)
  [pillars.items[0].tag]: 'SEGUIMIENTO',
  [pillars.items[0].line]: 'Su inversión, siempre visible.',
  [pillars.items[0].detail]:
    'Un panel privado donde podrá consultar el resumen de su inversión, el historial de pagos y los detalles de su cuenta, disponible en la web y en las aplicaciones para iOS y Android.',
  [pillars.items[1].tag]: 'INFORMACIÓN',
  [pillars.items[1].line]: 'Informes periódicos y claros',
  [pillars.items[1].detail]:
    'Nuestro equipo publica informes trimestrales y actualizaciones privadas sobre el proyecto para que siempre esté informado sobre su progreso.',
  [pillars.items[2].tag]: 'PROTECCIÓN',
  [pillars.items[2].line]: 'Sus documentos, almacenados de forma segura',
  [pillars.items[2].detail]:
    'Sus acuerdos firmados y documentos de inversión se almacenan de forma privada y solo usted y el equipo de Solara Global pueden acceder a ellos.',

  // why invest with Solara Global
  [why.subtitle]: 'Su capital, nuestro compromiso.',
  [why.items[1].title]: 'Informes transparentes',
  [why.items[1].text]: 'Informes trimestrales y actualizaciones privadas para que siempre tenga acceso a información clara y completa.',
  [why.items[3].title]: 'Portal privado para inversionistas',
  [why.items[3].text]: 'Su propia cuenta, creada automáticamente y disponible tanto en la web como en dispositivos móviles.',
  [why.items[5].title]: 'Atención personalizada',
  [why.items[5].text]: '¿Tiene preguntas sobre su inversión? Nuestro equipo está a solo un mensaje de distancia.',

  // inside the investor portal
  [portalTeaser.title]: 'Dentro del portal para inversionistas',
  [portalTeaser.subtitle]: 'Todo lo que obtiene al convertirse en inversionista.',
  [portalTeaser.items[0].title]: 'Novedades del proyecto',
  [portalTeaser.items[0].text]: 'Reciba actualizaciones privadas sobre las noticias, avances y logros del proyecto directamente de nuestro equipo.',
  [portalTeaser.items[1].title]: 'Informes trimestrales',
  [portalTeaser.items[1].text]: 'Consulte y descargue todos los informes trimestrales desde un solo lugar.',
  [portalTeaser.items[2].title]: 'Programa de referidos',
  [portalTeaser.items[2].text]: 'Comparta su código personal de referido y dé seguimiento a los inversionistas que se incorporen a través de él.',
  'Investors only': 'Exclusivo para inversionistas',
};

/** "Solara Portal" card titles: [coloured word, rest]. Spanish puts Solara last: Portal Solara, Informes de Solara, Bóveda Solara. */
export const ES_PILLAR: Record<string, [string, string]> = {
  Portal: ['Portal', 'Solara'],
  Reports: ['Informes', 'de Solara'],
  Vault: ['Bóveda', 'Solara'],
};
