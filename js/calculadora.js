function redondearUSM(nota) {
  return Math.floor(nota + 0.5);
}

function parseNotas(texto) {
  if (!texto || !String(texto).trim()) return [];
  const limpio = String(texto).replace(/[()[\]{}]/g, " ");
  return limpio
    .split(/[,;\s]+/)
    .map((n) => parseFloat(n.trim().replace(",", ".")))
    .filter((n) => !isNaN(n));
}

function promedioLista(arr) {
  if (!arr || arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

const PLANTILLAS_EVALUACION = {
  MAT070: [
    { nombre: "Certámenes (Req. Prom >= 50)", peso: 75, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Controles", peso: 25, cantidad: 4, notas: "", subitems: [] }
  ],
  MAT060: "MAT070",
  MAT071: "MAT070",
  MAT061: "MAT070",
  MAT00225: "MAT070",
  MAT03325: "MAT070",

  FIS100: [
    {
      nombre: "Cátedra (PS >= 55)",
      peso: 75,
      cantidad: 2,
      notas: "",
      subitems: [
        { nombre: "Certámenes (Prom >= 50)", peso: 75, cantidad: 3, nota: "" },
        { nombre: "Controles", peso: 25, cantidad: 4, nota: "" }
      ]
    },
    {
      nombre: "Laboratorio (NL >= 55)",
      peso: 25,
      cantidad: 2,
      notas: "",
      subitems: [
        { nombre: "Controles Lab", peso: 30, cantidad: 4, nota: "" },
        { nombre: "Informes Lab", peso: 70, cantidad: 4, nota: "" }
      ]
    }
  ],
  FIS11125: "FIS100",
  FIS12125: "FIS100",
  FIS13125: "FIS100",

  IWG400: [
    { nombre: "Presentaciones", peso: 20, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Tareas", peso: 20, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Informes", peso: 20, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Proyectos (Req >= 55)", peso: 40, cantidad: 1, notas: "", subitems: [] }
  ],

  EFI200: [{ nombre: "Evaluación Continua", peso: 100, cantidad: 1, notas: "", subitems: [] }],
  EFI201: "EFI200",

  INF129: [
    { nombre: "Certámenes (Req >= 50)", peso: 60, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Controles", peso: 20, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Tareas (Req >= 50)", peso: 10, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Trabajo de Investigación", peso: 10, cantidad: 1, notas: "", subitems: [] }
  ],

  ELO20125: [
    { nombre: "Certámenes", peso: 75, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Controles", peso: 25, cantidad: 4, notas: "", subitems: [] }
  ],

  ELO20225: [
    { nombre: "Tareas (Req >= 55)", peso: 40, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Controles", peso: 20, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Certamen Global", peso: 40, cantidad: 1, notas: "", subitems: [] }
  ],

  HXW006: [{ nombre: "Evaluaciones Syllabus", peso: 100, cantidad: 3, notas: "", subitems: [] }],
  HXW007: "HXW006",
  HMN70625: "HXW006",
  HMN70725: "HXW006",
  HMN70925: "HXW006",

  MAT71225: [
    { nombre: "Certámenes (Req >= 55)", peso: 60, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Controles Laboratorio (Req >= 55)", peso: 40, cantidad: 3, notas: "", subitems: [] }
  ],

  ELO20325: [
    { nombre: "Certámenes", peso: 40, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Controles", peso: 30, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Tareas", peso: 30, cantidad: 3, notas: "", subitems: [] }
  ],

  MAT70725: [
    { nombre: "Pruebas Escritas (Todas >= 40)", peso: 75, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Controles", peso: 15, cantidad: 3, notas: "", subitems: [] },
    {
      nombre: "Laboratorios (La)",
      peso: 10,
      cantidad: 3,
      notas: "",
      subitems: [
        { nombre: "% Asistencia", peso: 30, cantidad: 1, nota: "" },
        { nombre: "Control Lab 1", peso: 35, cantidad: 1, nota: "" },
        { nombre: "Control Lab 2", peso: 35, cantidad: 1, nota: "" }
      ]
    }
  ],

  ELO20425: [
    {
      nombre: "Certámenes (Req. NC >= 55)",
      peso: 50,
      cantidad: 3,
      notas: "",
      subitems: [
        { nombre: "Certamen 1", peso: 33.33, cantidad: 1, nota: "" },
        { nombre: "Certamen 2", peso: 33.33, cantidad: 1, nota: "" },
        { nombre: "Certamen 3", peso: 33.34, cantidad: 1, nota: "" }
      ]
    },
    { nombre: "Talleres", peso: 30, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Controles", peso: 20, cantidad: 4, notas: "", subitems: [] }
  ],

  ELO30625: [
    { nombre: "Certámenes (Req >= 55)", peso: 50, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Talleres", peso: 30, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Controles", peso: 20, cantidad: 2, notas: "", subitems: [] }
  ],

  ELO30725: [
    { nombre: "Certámenes", peso: 40, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Controles", peso: 10, cantidad: 5, notas: "", subitems: [] },
    { nombre: "Informes", peso: 50, cantidad: 5, notas: "", subitems: [] }
  ],

  ELO30825: [
    {
      nombre: "Unidad 1",
      peso: 27,
      cantidad: 2,
      notas: "",
      subitems: [
        { nombre: "Certamen 1", peso: 90, cantidad: 1, nota: "" },
        { nombre: "Tarea 1", peso: 10, cantidad: 1, nota: "" }
      ]
    },
    {
      nombre: "Unidad 2",
      peso: 28,
      cantidad: 2,
      notas: "",
      subitems: [
        { nombre: "Certamen 2", peso: 90, cantidad: 1, nota: "" },
        { nombre: "Tarea 2", peso: 10, cantidad: 1, nota: "" }
      ]
    },
    {
      nombre: "Unidad 3",
      peso: 25,
      cantidad: 2,
      notas: "",
      subitems: [
        { nombre: "Certamen 3", peso: 90, cantidad: 1, nota: "" },
        { nombre: "Tarea 3", peso: 10, cantidad: 1, nota: "" }
      ]
    },
    {
      nombre: "Unidad 4",
      peso: 20,
      cantidad: 2,
      notas: "",
      subitems: [
        { nombre: "Certamen 4", peso: 90, cantidad: 1, nota: "" },
        { nombre: "Tarea 4", peso: 10, cantidad: 1, nota: "" }
      ]
    }
  ],

  ELO30525: [
    { nombre: "Certámenes", peso: 40, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Controles", peso: 10, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Informes", peso: 50, cantidad: 5, notas: "", subitems: [] }
  ],

  ELO30926: [
    { nombre: "Certámenes", peso: 60, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Tareas", peso: 40, cantidad: 4, notas: "", subitems: [] }
  ],

  ELO31325: [
    { nombre: "Controles", peso: 55, cantidad: 5, notas: "", subitems: [] },
    { nombre: "Certamen Global", peso: 45, cantidad: 1, notas: "", subitems: [] }
  ],
  ELO31425: "ELO31325",

  ELO31225: [
    { nombre: "Certámenes (Req >= 40)", peso: 40, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Controles", peso: 30, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Tareas", peso: 30, cantidad: 3, notas: "", subitems: [] }
  ],

  ELO31125: [
    { nombre: "Informes", peso: 40, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Exposiciones", peso: 40, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Controles", peso: 20, cantidad: 4, notas: "", subitems: [] }
  ],

  ELO41626: [
    { nombre: "Controles (Req >= 55)", peso: 30, cantidad: 5, notas: "", subitems: [] },
    { nombre: "Sesiones Evaluadas (Req >= 55)", peso: 70, cantidad: 5, notas: "", subitems: [] }
  ],

  ELO71525: [
    { nombre: "Certámenes", peso: 80, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Tareas", peso: 20, cantidad: 3, notas: "", subitems: [] }
  ],

  ELO41726: [
    { nombre: "Quices", peso: 18, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Experiencias Evaluadas", peso: 42, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Certámenes (Req >= 40)", peso: 40, cantidad: 2, notas: "", subitems: [] }
  ],

  ELO41926: [
    { nombre: "Pre-Informes", peso: 25, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Informes Finales", peso: 25, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Controles (Req > 50)", peso: 40, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Apreciación", peso: 10, cantidad: 1, notas: "", subitems: [] }
  ],

  ELO41826: [
    { nombre: "Certamen 1", peso: 30, cantidad: 1, notas: "", subitems: [] },
    { nombre: "Certamen 2", peso: 30, cantidad: 1, notas: "", subitems: [] },
    { nombre: "Certamen 3", peso: 40, cantidad: 1, notas: "", subitems: [] }
  ],

  IND73225: [
    { nombre: "Certámenes", peso: 70, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Tareas", peso: 30, cantidad: 3, notas: "", subitems: [] }
  ],

  ICS70325: [
    { nombre: "Certámenes", peso: 50, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Controles", peso: 25, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Tareas", peso: 25, cantidad: 3, notas: "", subitems: [] }
  ],

  IND73325: [
    { nombre: "Certámenes", peso: 50, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Informes", peso: 30, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Presentaciones", peso: 20, cantidad: 2, notas: "", subitems: [] }
  ],

  ELO42126: [
    { nombre: "Preinformes", peso: 20, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Informes", peso: 80, cantidad: 4, notas: "", subitems: [] }
  ],

  INF30625: [
    { nombre: "Controles (Req >= 50)", peso: 50, cantidad: 4, notas: "", subitems: [] },
    { nombre: "Proyectos (Req >= 50)", peso: 50, cantidad: 2, notas: "", subitems: [] }
  ],

  ICS70526: [
    { nombre: "Certamen 1 (Req >= 55)", peso: 20, cantidad: 1, notas: "", subitems: [] },
    { nombre: "Certamen 2 (Req >= 55)", peso: 30, cantidad: 1, notas: "", subitems: [] },
    { nombre: "Análisis de Casos (Req >= 55)", peso: 30, cantidad: 3, notas: "", subitems: [] },
    { nombre: "Presentación Prototipo (Req >= 55)", peso: 20, cantidad: 1, notas: "", subitems: [] }
  ],

  ICS70626: [
    { nombre: "Certámenes (Req >= 55)", peso: 40, cantidad: 2, notas: "", subitems: [] },
    { nombre: "Presentaciones Proyecto (Req >= 55)", peso: 60, cantidad: 3, notas: "", subitems: [] }
  ]
};

function obtenerPlantillaInicial(sigla) {
  let tpl = PLANTILLAS_EVALUACION[sigla];
  if (typeof tpl === "string") {
    tpl = PLANTILLAS_EVALUACION[tpl];
  }
  if (!tpl) {
    return [
      { nombre: "Certámenes", peso: 60, cantidad: 2, notas: "", subitems: [] },
      { nombre: "Evaluaciones / Tareas", peso: 40, cantidad: 3, notas: "", subitems: [] }
    ];
  }
  return JSON.parse(JSON.stringify(tpl));
}

function evaluarItemIndividual(item) {
  const pesoCat = parseFloat(item.peso) || 0;
  const subitems = Array.isArray(item.subitems) ? item.subitems : [];

  // Modo con sub-ítems ponderados
  if (subitems.length > 0) {
    let sumaSubPesos = 0;
    let acumuladoSub = 0;
    let subPesoEvaluado = 0;
    let notasIngresadas = 0;
    let notasTotales = subitems.length;

    subitems.forEach((sub) => {
      const sp = parseFloat(sub.peso) || 0;
      sumaSubPesos += sp;
      const notasSub = parseNotas(sub.nota);
      if (notasSub.length > 0) {
        const promSub = promedioLista(notasSub);
        acumuladoSub += promSub * (sp / 100);
        subPesoEvaluado += sp;
        notasIngresadas++;
      }
    });

    const tieneNotas = subPesoEvaluado > 0;
    const promActualizado = subPesoEvaluado > 0 ? acumuladoSub / (subPesoEvaluado / 100) : null;
    const aporteReal = acumuladoSub * (pesoCat / 100);
    const pesoEfectivoEvaluado = pesoCat * (subPesoEvaluado / 100);

    return {
      tieneNotas,
      promedioCategoria: promActualizado,
      sumaSubPesos: Math.round(sumaSubPesos * 100) / 100,
      aporteReal,
      pesoEfectivoEvaluado,
      pesoMaximo: pesoCat,
      notasIngresadas,
      notasTotales,
      notasFaltantes: Math.max(0, notasTotales - notasIngresadas),
      excesoNotas: 0
    };
  }

  // Modo simple: "cantidad" manda de forma estricta
  const todasLasNotas = parseNotas(item.notas);
  const notasTotales = Math.max(1, parseInt(item.cantidad, 10) || 1);
  const excesoNotas = Math.max(0, todasLasNotas.length - notasTotales);
  const notasValidas = todasLasNotas.slice(0, notasTotales);
  const notasIngresadas = notasValidas.length;

  if (notasIngresadas > 0) {
    const prom = promedioLista(notasValidas);
    const fraccionEvaluada = notasIngresadas / notasTotales;
    const pesoEfectivoEvaluado = pesoCat * fraccionEvaluada;
    const aporteReal = prom * (pesoEfectivoEvaluado / 100);

    return {
      tieneNotas: true,
      promedioCategoria: prom,
      sumaSubPesos: 100,
      aporteReal,
      pesoEfectivoEvaluado,
      pesoMaximo: pesoCat,
      notasIngresadas,
      notasTotales,
      notasFaltantes: Math.max(0, notasTotales - notasIngresadas),
      excesoNotas
    };
  }

  return {
    tieneNotas: false,
    promedioCategoria: null,
    sumaSubPesos: 100,
    aporteReal: 0,
    pesoEfectivoEvaluado: 0,
    pesoMaximo: pesoCat,
    notasIngresadas: 0,
    notasTotales,
    notasFaltantes: notasTotales,
    excesoNotas: 0
  };
}

function evaluarRamoFlexible(items) {
  let sumaPesos = 0;
  let acumuladoPonderado = 0;
  let pesoEvaluado = 0;
  let totalFaltantes = 0;
  const detallesItems = [];
  const pendientesDetalle = [];

  items.forEach((item) => {
    const peso = parseFloat(item.peso) || 0;
    sumaPesos += peso;

    const det = evaluarItemIndividual(item);
    detallesItems.push(det);

    acumuladoPonderado += det.aporteReal;
    pesoEvaluado += det.pesoEfectivoEvaluado;
    totalFaltantes += det.notasFaltantes;

    if (det.notasFaltantes > 0 && peso > 0) {
      pendientesDetalle.push({
        nombre: item.nombre,
        faltantes: det.notasFaltantes,
        totales: det.notasTotales
      });
    }
  });

  const nfExacta = acumuladoPonderado;
  const nfRedondeada = redondearUSM(nfExacta);

  const pesoRestante = Math.max(0, 100 - pesoEvaluado);
  let notaNecesaria = null;
  if (pesoRestante > 0.01 && nfExacta < 54.5) {
    notaNecesaria = ((54.5 - nfExacta) / (pesoRestante / 100)).toFixed(1);
  }

  return {
    detallesItems,
    sumaPesos: Math.round(sumaPesos * 100) / 100,
    pesoEvaluado: Math.round(pesoEvaluado * 100) / 100,
    pesoRestante: Math.round(pesoRestante * 100) / 100,
    totalFaltantes,
    pendientesDetalle,
    nfExacta: nfExacta.toFixed(2),
    nfRedondeada,
    aprobado: nfRedondeada >= 55,
    notaNecesaria
  };
}