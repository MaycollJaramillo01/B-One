// Contenido piloto. Importes en pesos colombianos, duración en minutos.
// Cada dimensión incluye nombre, práctica evaluada y medida sugerida.
export const catalog = [
  {
    id: "dna",
    name: "Organizational DNA Scan",
    category: "Organización",
    price: 0,
    minutes: 5,
    description:
      "Descubre cómo se conectan la cultura, la estructura y las capacidades de tu empresa.",
    dimensions: [
      [
        "Cultura y propósito",
        "Los equipos relacionan sus tareas diarias con el propósito de la organización.",
        "Reúne a cada equipo para vincular dos tareas habituales con una meta de la empresa.",
      ],
      [
        "Estructura y gobierno",
        "Cada decisión importante tiene un responsable y un plazo definidos.",
        "Documenta las cinco decisiones más frecuentes con su responsable y fecha límite.",
      ],
      [
        "Procesos",
        "Los procesos críticos tienen instrucciones actualizadas que el equipo utiliza.",
        "Elige un proceso frecuente y valida sus instrucciones con dos personas que lo ejecuten.",
      ],
      [
        "Talento",
        "Los responsables revisan las necesidades de formación de sus equipos.",
        "Registra una brecha de habilidades por equipo y acuerda una práctica mensual.",
      ],
      [
        "Innovación",
        "Probamos nuevas ideas a pequeña escala antes de extenderlas.",
        "Diseña un piloto de dos semanas con una hipótesis y un indicador de éxito.",
      ],
      [
        "Resultados",
        "Revisamos indicadores para ajustar las prioridades del negocio.",
        "Selecciona tres indicadores y fija una reunión mensual para decidir ajustes.",
      ],
    ],
  },
  {
    id: "ai",
    name: "AI Readiness Assessment",
    category: "IA",
    price: 149000,
    minutes: 10,
    description:
      "Evalúa si tu organización está lista para adoptar y ampliar el uso de IA.",
    dimensions: [
      [
        "Estrategia",
        "Tenemos casos de uso de IA priorizados por su valor para el negocio.",
        "Ordena tres posibles casos de uso por beneficio, riesgo y esfuerzo.",
      ],
      [
        "Datos",
        "Comprobamos la calidad de los datos antes de usarlos con IA.",
        "Define una muestra de referencia y comprueba la proporción de registros incompletos.",
      ],
      [
        "Infraestructura",
        "Contamos con un entorno de pruebas separado de la operación diaria.",
        "Prepara un entorno aislado con datos de ejemplo para probar una tarea.",
      ],
      [
        "Habilidades",
        "El personal sabe cuándo revisar o descartar una respuesta de IA.",
        "Organiza una sesión con errores de ejemplo y criterios de revisión.",
      ],
      [
        "Adopción",
        "Cada piloto tiene una persona responsable de acompañar a los usuarios.",
        "Nombra a un referente por equipo para documentar dudas y resolver bloqueos.",
      ],
      [
        "Medición",
        "Comparamos el desempeño con IA frente al desempeño inicial.",
        "Mide tiempo y tasa de correcciones antes y después de un piloto.",
      ],
    ],
  },
  {
    id: "gov",
    name: "AI Governance Readiness",
    category: "Gobierno",
    price: 179000,
    minutes: 10,
    description:
      "Revisa las políticas, los riesgos y los controles de uso responsable de IA.",
    dimensions: [
      [
        "Inventario",
        "Mantenemos un listado actualizado de herramientas de IA y sus responsables.",
        "Crea un registro de herramientas, usuarios y finalidades.",
      ],
      [
        "Privacidad",
        "Clasificamos los datos que pueden compartirse con cada herramienta.",
        "Define ejemplos de datos permitidos y restringidos con los responsables internos.",
      ],
      [
        "Supervisión",
        "Las decisiones de alto impacto reciben revisión humana.",
        "Asigna un revisor y un mecanismo para detener decisiones dudosas.",
      ],
      [
        "Transparencia",
        "Las personas afectadas saben cuándo interviene un sistema de IA.",
        "Identifica los puntos de interacción y prepara un aviso comprensible.",
      ],
      [
        "Riesgos",
        "Evaluamos errores y sesgos antes de aprobar nuevos usos.",
        "Diseña casos de prueba representativos y registra las diferencias de resultados.",
      ],
      [
        "Incidentes",
        "Contamos con una ruta para reportar y corregir incidentes de IA.",
        "Ensaya un incidente ficticio y comprueba los tiempos de respuesta.",
      ],
    ],
  },
  {
    id: "process",
    name: "Business Process Maturity",
    category: "Procesos",
    price: 129000,
    minutes: 10,
    description:
      "Mide la eficiencia de tus procesos e identifica oportunidades de mejora.",
    dimensions: [
      [
        "Visibilidad",
        "Tenemos un mapa de los pasos que sigue cada solicitud del cliente.",
        "Traza el recorrido de una solicitud real desde la entrada hasta la entrega.",
      ],
      [
        "Roles",
        "Cada transición entre áreas tiene criterios claros de entrega.",
        "Acuerda con ambas áreas los requisitos de aceptación y devolución.",
      ],
      [
        "Calidad",
        "Registramos errores recurrentes y sus causas.",
        "Clasifica los últimos diez errores y trabaja sobre la causa más habitual.",
      ],
      [
        "Tiempos",
        "Medimos cuánto tiempo pasa una tarea en espera.",
        "Registra tiempos de espera durante una semana y localiza el mayor retraso.",
      ],
      [
        "Automatización",
        "Revisamos qué actividades repetitivas pueden automatizarse.",
        "Selecciona una tarea de bajo riesgo y estima horas ahorradas en una prueba.",
      ],
      [
        "Mejora continua",
        "Verificamos el efecto de los cambios en cada proceso.",
        "Compara el mismo indicador antes y después de modificar un paso.",
      ],
    ],
  },
  {
    id: "esg",
    name: "ESG Maturity Assessment",
    category: "Sostenibilidad",
    price: 159000,
    minutes: 10,
    description:
      "Analiza tus prácticas ambientales, sociales y de gobierno corporativo.",
    dimensions: [
      [
        "Consumo",
        "Registramos el uso de agua y energía en la operación.",
        "Construye una línea base con tres meses de consumo por sede.",
      ],
      [
        "Residuos",
        "Medimos los residuos que generamos y su destino.",
        "Registra una semana de residuos por tipo y destino.",
      ],
      [
        "Personas",
        "Escuchamos al personal y hacemos seguimiento de sus propuestas.",
        "Elige un canal de consulta y publica el estado de las sugerencias.",
      ],
      [
        "Comunidad",
        "Consultamos a los grupos afectados por las actividades de la empresa.",
        "Identifica los grupos de interés y agenda dos conversaciones.",
      ],
      [
        "Proveedores",
        "Evaluamos prácticas sociales y ambientales de nuestros proveedores.",
        "Prueba una lista de criterios con los tres proveedores principales.",
      ],
      [
        "Gestión",
        "La dirección revisa metas de sostenibilidad con indicadores concretos.",
        "Asigna responsables y fechas de revisión a dos indicadores prioritarios.",
      ],
    ],
  },
  {
    id: "evolution",
    name: "Integrated Evolution Assessment",
    category: "Organización",
    price: 199000,
    minutes: 12,
    description:
      "Define qué capacidades reforzar para impulsar la transformación del negocio.",
    dimensions: [
      [
        "Visión",
        "La dirección comparte prioridades claras de transformación.",
        "Redacta tres prioridades con un resultado observable para cada una.",
      ],
      [
        "Portafolio",
        "Elegimos iniciativas según capacidad, valor y dependencias.",
        "Ordena las iniciativas e identifica cuáles compiten por el mismo recurso.",
      ],
      [
        "Coordinación",
        "Las áreas resuelven juntas los bloqueos entre proyectos.",
        "Agenda una revisión quincenal de dependencias y acuerdos.",
      ],
      [
        "Cambio",
        "Acompañamos al personal durante la transición a nuevas formas de trabajo.",
        "Selecciona un grupo piloto y recoge dificultades tras cada cambio.",
      ],
      [
        "Recursos",
        "Revisamos el tiempo y presupuesto disponibles antes de asumir iniciativas.",
        "Estima horas por rol y ajusta la cantidad de iniciativas simultáneas.",
      ],
      [
        "Aprendizaje",
        "Las lecciones de proyectos anteriores se aplican en los nuevos.",
        "Integra una revisión de lecciones aprendidas en el inicio del próximo proyecto.",
      ],
    ],
  },
];
export const scale = [
  "Nunca",
  "Casi nunca",
  "A veces",
  "Casi siempre",
  "Siempre",
];
export const product = (id) => catalog.find((p) => p.id === id);
const followup = {
  ai: [
    "Estimamos el beneficio esperado de cada proyecto de IA antes de invertir en él.",
    "Cada fuente de datos usada por un modelo tiene un responsable de corregir errores.",
    "Probamos el comportamiento de las herramientas ante entradas incompletas o atípicas.",
    "Quienes usan IA en su trabajo reciben formación específica para su función.",
    "Recogemos comentarios de los usuarios durante el piloto y ajustamos el proceso.",
    "Registramos cuánto cuesta revisar y corregir los resultados generados.",
  ],
  gov: [
    "Revisamos las herramientas autorizadas cuando cambia su finalidad.",
    "Antes de usar un proveedor revisamos sus condiciones de conservación de datos.",
    "Un revisor puede detener una decisión automatizada y dejar constancia del motivo.",
    "Explicamos a los usuarios cómo solicitar una revisión de la decisión.",
    "Documentamos los riesgos pendientes y la persona que acepta cada uno.",
    "Tras un incidente, comprobamos que la medida correctiva evita que se repita.",
  ],
  process: [
    "Las personas que ejecutan el proceso actualizan el mapa cuando cambia un paso.",
    "Cuando una entrega está incompleta, el área receptora sabe a quién avisar.",
    "Verificamos que las correcciones reducen la repetición del mismo error.",
    "Identificamos en qué etapa se concentran los retrasos de cada entrega.",
    "Antes de automatizar una tarea evaluamos las excepciones que requieren intervención.",
    "El personal que opera el proceso participa en las revisiones de resultados.",
  ],
  esg: [
    "Comparamos el consumo de recursos por unidad producida o servicio prestado.",
    "Revisamos con nuestros gestores de residuos cuánto material se recupera.",
    "Informamos al personal de las acciones tomadas a partir de sus sugerencias.",
    "Registramos compromisos con la comunidad y comprobamos su cumplimiento.",
    "Pedimos evidencias concretas de las prácticas declaradas por los proveedores.",
    "Incluimos los resultados de sostenibilidad en decisiones de inversión.",
  ],
  evolution: [
    "Cada equipo traduce la visión de cambio en una meta que puede medir.",
    "Detenemos proyectos cuando dejan de responder a las prioridades del negocio.",
    "Las áreas afectadas conocen los cambios antes de que se implementen.",
    "Comprobamos si el personal utiliza las nuevas prácticas tras la capacitación.",
    "Ajustamos los plazos cuando cambia la disponibilidad de personas o presupuesto.",
    "Compartimos con otros equipos los resultados de los experimentos que no funcionaron.",
  ],
};
export const questions = (p) =>
  p.dimensions.flatMap(([area, text], i) =>
    p.price
      ? [
          { area, text },
          { area, text: followup[p.id][i] },
        ]
      : [{ area, text }],
  );
export const storefront = catalog.map(({ dimensions, ...p }) => ({
  ...p,
  count: questions(product(p.id)).length,
}));
