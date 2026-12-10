/*
  Catálogo de Pazo de Valdomiño.
  Textos tomados de la web actual (pazovaldomino.es, diciembre 2026).
  Los campos en null tienen errores o faltan en la web actual: confirmar con la destilería
  (ver INFORME.md, apartado "Datos a confirmar").
*/
const BRANDS = {
  pv: 'Pazo de Valdomiño',
  ada: 'ADA Organic',
  cilantro: 'Cilantro',
  fdf: 'Fonte do Frade',
  gal: 'Galifornia',
  danger: 'Danger'
};

const NEVERA = 'Manténgase en la nevera. No se recomienda el congelador para no desvirtuar su paladar original.';
const FRESCO = 'Conservar en lugar fresco, seco, al abrigo de la luz y en envase cerrado. No se recomienda el congelador para no desvirtuar su paladar original.';

const PRODUCTS = [
  // ---------- Pazo de Valdomiño (gama premium, botella blanca) ----------
  { id: 'pv-aguardiente', brand: 'pv', name: 'Aguardiente de orujo', code: 'AGR 3', type: 'Aguardiente', abv: 40, seal: 'Orujo de Galicia · IG',
    elab: 'Destilado elaborado con Aguardiente de Orujo de Albariño mediante triple destilación. Permanece en reposo un año previamente a su embotellado.',
    cata: 'Brillante, muy cristalino con aromas secundarios, matices de frutas, toques de rosa y ligeramente dulce.',
    consumo: NEVERA },
  { id: 'pv-hierbas', brand: 'pv', name: 'Licor de hierbas', code: 'LCR 7', type: 'Licor de hierbas', abv: 30, seal: 'Licor de hierbas de Galicia · IG',
    elab: 'Licor elaborado macerando en frío una selección natural de 7 hierbas aromáticas y medicinales en Aguardiente de Orujo de Galicia. Después se destila y se le añade el azúcar. Antes de su embotellado, se mantiene en reposo durante al menos tres meses.',
    cata: 'Cristalino, de color limón maduro, donde predominan los aromas dulces de los cítricos, además de la fragancia que aportan las diferentes plantas aromáticas utilizadas.',
    consumo: NEVERA },
  { id: 'pv-cafe', brand: 'pv', name: 'Licor café', code: 'LCR 31', type: 'Licor café', abv: 30, seal: 'Licor café de Galicia · IG',
    elab: 'Licor elaborado macerando en Aguardiente de Orujo de Galicia los mejores cafés de la zona de Cerrado (Brasil) durante 31 días. Transcurrido este tiempo, se filtra y se añade azúcar hasta su perfecta disolución. Posteriormente, se mantiene en reposo doce meses antes de ser embotellado.',
    cata: 'Gran intensidad aromática con notas cítricas, de cacao, vainilla y frutos secos.',
    consumo: NEVERA },

  // ---------- ADA Organic ----------
  { id: 'ada-london', brand: 'ada', name: 'London Dry Gin', type: 'Ginebra ecológica', abv: 40, seal: 'Ecológica · CRAEGA',
    elab: 'Macerado de los botánicos orgánicos en alcohol orgánico de cereal y agua, se destila varias veces. Por último, se rebaja con agua hasta obtener el grado adecuado, se filtra y se deja reposar.',
    cata: 'Ginebra ecológica de triple destilación. Una ginebra clásica, franca, limpia, donde prevalece indiscutiblemente entre sus 9 botánicos el enebro.',
    consumo: null },
  { id: 'ada-berries', brand: 'ada', name: 'Gin Berries', type: 'Ginebra ecológica', abv: 37.5, seal: 'Ecológica · CRAEGA',
    elab: 'Macerado de los botánicos y frutos rojos orgánicos en alcohol orgánico de cereal y agua, se destilan varias veces, se añade el aroma natural de fresa y por último se adiciona agua y azúcar hasta obtener el grado y dulzor adecuado, se filtra y se deja reposar.',
    cata: 'En boca el resultado es una ginebra suave, amable, debido a su triple destilación, y donde destaca nuevamente el sabor a fresas.',
    consumo: null },

  // ---------- Cilantro ----------
  { id: 'cilantro', brand: 'cilantro', name: 'Licor de hierbas Cilantro', code: '1877', type: 'Licor de hierbas', abv: 33,
    elab: 'Licor elaborado macerando en Aguardiente de Orujo hierbas aromáticas y medicinales (cilantro, canela, anís y otras). Reposo de tres meses previo a su embotellado. Receta introducida en 1877 por el goianés D. Manuel Ozores y transmitida desde entonces a través de generaciones.',
    cata: 'Cristalino, de color tostado con aromas balsámicos y dulces, aparición de algún toque de cítricos, muy digestivo.',
    consumo: NEVERA },

  // ---------- Fonte do Frade ----------
  { id: 'fdf-cafe', brand: 'fdf', name: 'Licor café de Galicia', type: 'Licor café', abv: 30, seal: 'Licor café de Galicia · IG',
    elab: 'Licor elaborado mediante maceración en frío de nuestro aguardiente con una selección de café natural procedente de la zona de Cerrado (Brasil) durante al menos un mes, donde también se le aportará cáscara de naranja y nuez moscada. Posteriormente, se filtra, se añade azúcar hasta su perfecta disolución y se mantiene en reposo doce meses antes de ser embotellado.',
    cata: 'Color acastañado atractivo y brillante. Gran intensidad aromática, suave, dulce y con matices de cacao.',
    consumo: NEVERA },
  { id: 'fdf-hierbas', brand: 'fdf', name: 'Licor de hierbas de Galicia', type: 'Licor de hierbas', abv: null, seal: 'Licor de hierbas de Galicia · IG',
    elab: 'Licor elaborado mediante maceración en frío de nuestro aguardiente con una elección de las mejores hierbas durante al menos un mes. Posteriormente se destila, obteniendo un producto cristalino y perfectamente ensamblado. Se endulza, se le añade el color característico de los licores de hierbas y reposa al menos seis meses antes de su embotellado.',
    cata: 'Brillante, de color limón maduro. Predominan los aromas dulces de los cítricos, además de la fragancia que aportan las diferentes plantas aromáticas utilizadas.',
    consumo: NEVERA },
  { id: 'fdf-aguardiente', brand: 'fdf', name: 'Aguardiente de Galicia', type: 'Aguardiente', abv: 40, seal: 'Orujo de Galicia · IG',
    elab: 'Destilado elaborado con bagazo seleccionado de uva albariña, que se fermenta durante veinte días para dar paso, posteriormente, a su triple destilación. Permanece en reposo durante un año. Finalmente, se procede a su embotellado.',
    cata: 'Brillante, cristalino, con tonos plateados. Gran intensidad, con aromas secundarios y toques de frutos secos, rosas y ligeramente dulce.',
    consumo: NEVERA },
  { id: 'fdf-tostada', brand: 'fdf', name: 'Tostada licor', type: 'Crema', abv: 17,
    elab: 'Licor elaborado a partir de base láctea con un alto contenido en materia grasa, la cual le aporta untuosidad y persistencia. Aromatizada con extractos naturales, donde se le aporta un gusto y fragancia a toffee y vainilla.',
    cata: 'Licor muy untuoso con notas de toffee y vainilla. Agradable, se puede servir con hielo.',
    consumo: NEVERA },
  { id: 'fdf-crema', brand: 'fdf', name: 'Crema de licor', type: 'Crema', abv: 17,
    elab: 'Licor elaborado a partir de base láctea con un alto contenido en materia grasa, la cual le aporta untuosidad y persistencia. Aromatizada con extractos naturales, donde se le aporta un gusto y fragancia a toffee y vainilla.',
    cata: 'Licor muy untuoso con notas de toffee y vainilla. Agradable, se puede servir con hielo.',
    consumo: NEVERA },
  { id: 'fdf-miel', brand: 'fdf', name: 'Licor de miel', type: 'Licor', abv: null, elab: null, cata: null, consumo: NEVERA },
  { id: 'fdf-chocolate', brand: 'fdf', name: 'Crema de chocolate y cerezas', type: 'Crema', abv: null, elab: null, cata: null, consumo: NEVERA },

  // ---------- Galifornia ----------
  { id: 'gal-cafe', brand: 'gal', name: 'Licor de café', type: 'Licor café', abv: 30,
    elab: 'Licor elaborado macerando aguardiente de orujo y alcohol etílico de origen agrícola con una selección de los mejores cafés, macerado un mínimo de 15 días. A continuación, se filtra y se añade azúcar y el caramelo hasta la perfecta disolución. Posteriormente se mantiene en reposo antes de ser embotellado.',
    cata: 'Color marrón-rojizo atractivo y brillante. Gran intensidad aromática y sabor persistente a café, suave, dulce y con matices de cacao y cítricos.',
    consumo: FRESCO },
  { id: 'gal-jamaicano', brand: 'gal', name: 'Crema de café Jamaicano', type: 'Crema', abv: 15,
    elab: 'Licor elaborado a partir de base neutra con aromas y/o extractos naturales.',
    cata: 'Color marrón-rojizo atractivo y brillante, gran intensidad aromática y sabor persistente a café.',
    consumo: FRESCO + ' Se recomienda no mezclar con bebidas carbonatadas.' },
  { id: 'gal-crema', brand: 'gal', name: 'Crema de licor', type: 'Crema', abv: 17,
    elab: 'Licor elaborado a partir de base neutra con aromas y/o extractos naturales.',
    cata: 'Licor untuoso con notas de toffee y vainilla. Agradable, se puede servir con hielo.',
    consumo: FRESCO + ' Se recomienda no mezclar con bebidas carbonatadas.' },
  { id: 'gal-hierbas', brand: 'gal', name: 'Licor de hierbas', type: 'Licor de hierbas', abv: 30,
    elab: 'Licor elaborado destilando una selección de plantas aromáticas en alcohol etílico de origen agrícola. Después se mezcla con aguardiente de orujo, extractos aromáticos, azúcar y agua, y se añade el color característico de los licores de hierbas. Por último, se mantiene en reposo antes de ser embotellado.',
    cata: 'Brillante, de color limón maduro. Predominan los aromas balsámicos y dulces de los botánicos, además de la fragancia que aportan las diferentes plantas aromáticas utilizadas.',
    consumo: FRESCO },
  { id: 'gal-aguardiente', brand: 'gal', name: 'Aguardiente de orujo', type: 'Aguardiente', abv: 40,
    elab: 'Destilado elaborado con orujo de uva, que se fermenta durante un mínimo de dos a tres semanas para dar paso, posteriormente, a su destilación. A continuación, permanece en reposo y, finalmente, se procede a su embotellado.',
    cata: 'Brillante, cristalino, con tonos plateados. Gran intensidad, con aromas secundarios y toques de frutos secos, rosas y ligeramente dulce.',
    consumo: FRESCO },
  { id: 'gal-tostada', brand: 'gal', name: 'Tostada licor', type: 'Licor', abv: 30,
    elab: 'Licor elaborado mediante la disolución de azúcar, caramelizada en nuestras instalaciones, con aguardientes y aromas naturales.',
    cata: 'Brillante, color ámbar. Con aroma a nuez moscada, pasas, vainilla y fruta de hueso. Suave, intenso y bastante seco.',
    consumo: FRESCO },

  // ---------- Danger ----------
  { id: 'danger', brand: 'danger', name: 'Danger', type: 'Crema de licor', abv: null, elab: null, cata: null,
    consumo: 'Servir muy frío.' }
];
