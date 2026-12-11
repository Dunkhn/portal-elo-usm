const STORAGE_PROGRESO = "elo_usm_progreso_v11";
const STORAGE_CALCULADORAS = "elo_usm_calculadoras_v11";

const RAMOS_REPOSITORIO_DRIVE = ["ELO20125", "ELO20325", "ELO20425"];

// Enlaces oficiales públicos de las carpetas autorizadas en Google Drive
const DRIVE_LINKS_OFICIALES = {
  ELO20125: "https://drive.google.com/drive/folders/1-MGWKtnKK61YMFKst0PgPZTMj-PxJRA0?usp=sharing",
  ELO20325: "https://drive.google.com/drive/folders/148wARDEBJ8GJvNn9Gamt1e8GXxYJMUsR?usp=sharing",
  ELO20425: "https://drive.google.com/drive/folders/1pxomVvNX3uvpZMx82SUbhzMNj9fpPm3t?usp=sharing"
};

const AREAS_INFO = {
  matematica: { nombre: "Matemática", color: "#3b82f6" },
  fisica: { nombre: "Física", color: "#8b5cf6" },
  electronica: { nombre: "Electrónica", color: "#f59e0b" },
  informatica: { nombre: "Computación / Inf.", color: "#06b6d4" },
  gestion: { nombre: "Gestión / Economía", color: "#ec4899" },
  transversal: { nombre: "Sello / Transversal", color: "#64748b" },
  especialidad: { nombre: "Especialidad / Electivos", color: "#f97316" },
  titulacion: { nombre: "Titulación", color: "#ef4444" }
};

let asignaturas = [];
let progreso = {};
let calculadoras = {};
let siglaModalActual = null;

document.addEventListener("DOMContentLoaded", async () => {
  cargarLocalStorage();
  await cargarMalla();
  sincronizarCalculadorasConCursando();
  configurarNavegacionTabs();
  renderLeyenda();
  renderMalla();
  actualizarEstadisticas();
  inicializarModuloCalculadora();
  renderHistorialNotas();
  renderRepositorio();
  configurarEventosGlobales();
});

function cargarLocalStorage() {
  try {
    progreso = JSON.parse(localStorage.getItem(STORAGE_PROGRESO)) || {};
    calculadoras = JSON.parse(localStorage.getItem(STORAGE_CALCULADORAS)) || {};
  } catch {
    progreso = {};
    calculadoras = {};
  }
}

function guardarTodo() {
  localStorage.setItem(STORAGE_PROGRESO, JSON.stringify(progreso));
  localStorage.setItem(STORAGE_CALCULADORAS, JSON.stringify(calculadoras));
}

async function cargarMalla() {
  const resp = await fetch("data/malla.json");
  const data = await resp.json();
  asignaturas = data.asignaturas || [];

  asignaturas.forEach((r) => {
    if (!progreso[r.sigla]) {
      progreso[r.sigla] = { estado: "pendiente", nota: null };
    }
  });
}

function sincronizarCalculadorasConCursando() {
  asignaturas.forEach((r) => {
    const est = progreso[r.sigla]?.estado;
    if (est === "cursando") {
      if (!calculadoras[r.sigla]) {
        calculadoras[r.sigla] = obtenerPlantillaInicial(r.sigla);
      }
    } else {
      delete calculadoras[r.sigla];
    }
  });
  guardarTodo();
}

function configurarNavegacionTabs() {
  const tabs = document.querySelectorAll(".nav-tab");
  const contents = document.querySelectorAll(".tab-content");

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      contents.forEach((c) => c.classList.add("hidden"));

      btn.classList.add("active");
      const targetId = btn.getAttribute("data-tab");
      document.getElementById(targetId).classList.remove("hidden");

      if (targetId === "tab-calculadora") {
        sincronizarCalculadorasConCursando();
        renderCalculadoras();
      } else if (targetId === "tab-historial") {
        renderHistorialNotas();
      } else if (targetId === "tab-repositorio") {
        renderRepositorio();
      }
    });
  });
}

function estaDesbloqueado(ramo) {
  if (!ramo.prerrequisitos || ramo.prerrequisitos.length === 0) return true;
  return ramo.prerrequisitos.every(
    (pre) => progreso[pre] && progreso[pre].estado === "aprobado"
  );
}

function renderLeyenda() {
  const cont = document.getElementById("leyenda-areas");
  cont.innerHTML = Object.entries(AREAS_INFO)
    .map(
      ([, info]) =>
        `<span class="leyenda-item"><i style="background:${info.color}"></i>${info.nombre}</span>`
    )
    .join("");
}

function renderMalla() {
  const grid = document.getElementById("malla-grid");
  grid.innerHTML = "";

  for (let sem = 1; sem <= 10; sem++) {
    const ramosSem = asignaturas.filter((r) => r.semestre === sem);
    const sctSem = ramosSem.reduce((acc, r) => acc + (r.sct || 0), 0);
    const todosAprobados =
      ramosSem.length > 0 &&
      ramosSem.every((r) => progreso[r.sigla]?.estado === "aprobado");

    const col = document.createElement("div");
    col.className = "semestre-col";
    col.innerHTML = `
      <div class="semestre-header">
        <div>
          <span>Semestre ${sem}</span>
          <small class="sem-sct">${sctSem} SCT</small>
        </div>
        <button class="btn-aprobar-sem ${todosAprobados ? "activo" : ""}" title="Marcar o desmarcar todo el Semestre ${sem} como aprobado">
          ${todosAprobados ? "✓ Listo" : "✓ Sem"}
        </button>
      </div>
      <div class="semestre-ramos"></div>
    `;
    grid.appendChild(col);

    col.querySelector(".btn-aprobar-sem").addEventListener("click", () => {
      toggleAprobarSemestre(sem);
    });

    const listaCont = col.querySelector(".semestre-ramos");

    ramosSem.forEach((ramo) => {
      const info = progreso[ramo.sigla] || { estado: "pendiente", nota: null };
      const desbloqueado = estaDesbloqueado(ramo);
      const areaColor = (AREAS_INFO[ramo.area] || AREAS_INFO.transversal).color;

      const card = document.createElement("div");
      card.className = `ramo-card estado-${info.estado} ${
        desbloqueado ? "desbloqueado" : "bloqueado"
      }`;
      card.style.borderLeftColor = areaColor;

      const badgeNota =
        info.nota !== null
          ? `<span class="ramo-nota ${info.nota < 55 ? "nota-reprobada" : ""}">NF: ${info.nota}</span>`
          : "";

      card.innerHTML = `
        <div class="ramo-top">
          <span class="ramo-sigla">${ramo.sigla}</span>
          <div class="ramo-top-right">
            <span class="ramo-sct">${ramo.sct} SCT</span>
            <button class="btn-info-ramo" title="Ver detalles o editar nota final">?</button>
          </div>
        </div>
        <div class="ramo-nombre">${ramo.nombre}</div>
        <div class="ramo-meta">
          <span>${
            ramo.prerrequisitos.length === 0
              ? "Sin prerreq."
              : "Req: " + ramo.prerrequisitos.join(", ")
          }</span>
          ${badgeNota}
        </div>
      `;

      card.addEventListener("click", (e) => {
        if (e.target.closest(".btn-info-ramo")) return;
        if (!estaDesbloqueado(ramo) && info.estado === "pendiente") {
          alert(`Ramo bloqueado. Debes aprobar primero: ${ramo.prerrequisitos.join(", ")}`);
          return;
        }
        ciclarEstadoRamo(ramo.sigla);
      });

      card.querySelector(".btn-info-ramo").addEventListener("click", (e) => {
        e.stopPropagation();
        abrirModalFicha(ramo);
      });

      listaCont.appendChild(card);
    });
  }
}

function toggleAprobarSemestre(sem) {
  const ramosSem = asignaturas.filter((r) => r.semestre === sem);
  const todosAprobados = ramosSem.every(
    (r) => progreso[r.sigla]?.estado === "aprobado"
  );

  if (todosAprobados) {
    ramosSem.forEach((r) => {
      progreso[r.sigla] = { estado: "pendiente", nota: null };
    });
    limpiarDependientesEnCascada();
  } else {
    let huboPendientesBloqueados = false;
    ramosSem.forEach((r) => {
      if (progreso[r.sigla]?.estado !== "aprobado") {
        if (estaDesbloqueado(r)) {
          progreso[r.sigla].estado = "aprobado";
          delete calculadoras[r.sigla];
        } else {
          huboPendientesBloqueados = true;
        }
      }
    });
    if (huboPendientesBloqueados) {
      alert(
        "Se aprobaron los ramos desbloqueados del semestre. Algunos ramos quedaron pendientes porque tienen prerrequisitos de semestres anteriores sin aprobar."
      );
    }
  }

  sincronizarCalculadorasConCursando();
  renderMalla();
  actualizarEstadisticas();
}

function ciclarEstadoRamo(sigla) {
  const actual = progreso[sigla]?.estado || "pendiente";
  const siguiente =
    actual === "pendiente" ? "cursando" : actual === "cursando" ? "aprobado" : "pendiente";

  progreso[sigla].estado = siguiente;
  if (siguiente === "cursando") {
    agregarRamoACalculadora(sigla);
  } else {
    delete calculadoras[sigla];
  }

  if (siguiente === "pendiente") {
    progreso[sigla].nota = null;
  }
  if (actual === "aprobado" && siguiente !== "aprobado") {
    limpiarDependientesEnCascada();
  }

  guardarTodo();
  renderMalla();
  actualizarEstadisticas();
}

function limpiarDependientesEnCascada() {
  let cambio = true;
  while (cambio) {
    cambio = false;
    asignaturas.forEach((r) => {
      if (progreso[r.sigla].estado !== "pendiente" && !estaDesbloqueado(r)) {
        progreso[r.sigla] = { estado: "pendiente", nota: null };
        delete calculadoras[r.sigla];
        cambio = true;
      }
    });
  }
}

function actualizarEstadisticas() {
  const totalRamos = asignaturas.length;
  const aprobados = asignaturas.filter((r) => progreso[r.sigla]?.estado === "aprobado");
  const totalSCT = asignaturas.reduce((acc, r) => acc + (r.sct || 0), 0);
  const sctAprobados = aprobados.reduce((acc, r) => acc + (r.sct || 0), 0);
  const pct = totalRamos > 0 ? Math.round((aprobados.length / totalRamos) * 100) : 0;

  let sumaPonderada = 0;
  let sctConNota = 0;
  asignaturas.forEach((r) => {
    const nota = progreso[r.sigla]?.nota;
    if (nota !== null && nota !== undefined && r.sct > 0) {
      sumaPonderada += nota * r.sct;
      sctConNota += r.sct;
    }
  });
  const pga = sctConNota > 0 ? (sumaPonderada / sctConNota).toFixed(1) : "-";

  document.getElementById("sct-aprobados").textContent = `${sctAprobados} / ${totalSCT}`;
  document.getElementById("ramos-aprobados").textContent = `${aprobados.length} / ${totalRamos}`;
  document.getElementById("pga-global").textContent = pga;
  document.getElementById("porcentaje-avance").textContent = `${pct}%`;
}

function abrirModalFicha(ramo) {
  siglaModalActual = ramo.sigla;
  const info = progreso[ramo.sigla] || { estado: "pendiente", nota: null };
  document.getElementById("ficha-sigla").textContent = ramo.sigla;
  document.getElementById("ficha-nombre").textContent = ramo.nombre;
  document.getElementById("ficha-semestre").textContent = `${ramo.semestre}° Semestre`;
  document.getElementById("ficha-sct").textContent = `${ramo.sct} SCT`;
  document.getElementById("ficha-estado").textContent = info.estado.toUpperCase();
  document.getElementById("ficha-prereq").textContent =
    ramo.prerrequisitos.length > 0 ? ramo.prerrequisitos.join(", ") : "Ninguno";
  document.getElementById("ficha-regla").textContent = ramo.regla;
  document.getElementById("ficha-input-nota").value = info.nota !== null ? info.nota : "";

  document.getElementById("modal-ficha").classList.remove("hidden");
}

function inicializarModuloCalculadora() {
  const select = document.getElementById("select-agregar-ramo");
  asignaturas.forEach((r) => {
    const opt = document.createElement("option");
    opt.value = r.sigla;
    opt.textContent = `[Sem ${r.semestre}] ${r.sigla} - ${r.nombre}`;
    select.appendChild(opt);
  });

  select.addEventListener("change", () => {
    if (select.value) {
      progreso[select.value].estado = "cursando";
      agregarRamoACalculadora(select.value);
      select.value = "";
      guardarTodo();
      renderMalla();
      renderCalculadoras();
    }
  });

  document.getElementById("btn-cargar-cursando").addEventListener("click", () => {
    sincronizarCalculadorasConCursando();
    renderCalculadoras();
  });
}

function agregarRamoACalculadora(sigla) {
  if (!calculadoras[sigla]) {
    calculadoras[sigla] = obtenerPlantillaInicial(sigla);
    guardarTodo();
  }
}

function parsePorcentaje(valor) {
  const limpio = String(valor).replace(",", ".").trim();
  const num = parseFloat(limpio);
  return isNaN(num) ? 0 : num;
}

function renderCalculadoras() {
  const cont = document.getElementById("lista-calculadoras");
  const siglasActivas = Object.keys(calculadoras).filter(
    (sigla) => progreso[sigla]?.estado === "cursando"
  );

  if (siglasActivas.length === 0) {
    cont.innerHTML = `
      <div class="empty-state">
        <p>No tienes ramos marcados como <strong>Cursando</strong> en este momento.</p>
        <p class="muted">Haz clic en tus ramos actuales en la <strong>Malla Interactiva</strong> (color amarillo) para que aparezcan aquí automáticamente.</p>
      </div>
    `;
    actualizarResumenSemestral([]);
    return;
  }

  cont.innerHTML = "";
  const resultadosResumen = [];

  siglasActivas.forEach((sigla) => {
    const ramo = asignaturas.find((a) => a.sigla === sigla);
    if (!ramo) return;

    const items = calculadoras[sigla];
    const evalRes = evaluarRamoFlexible(items);
    resultadosResumen.push({ ramo, evalRes });

    const resumenPendientesTxt = evalRes.pendientesDetalle
      .map((p) => `${p.faltantes} en ${p.nombre}`)
      .join(", ");

    const card = document.createElement("div");
    card.className = "calc-card";
    card.innerHTML = `
      <div class="calc-card-header">
        <div>
          <span class="modal-badge">${ramo.sigla}</span>
          <span class="calc-sct">${ramo.sct} SCT</span>
          <h3>${ramo.nombre}</h3>
        </div>
        <div class="calc-header-btns">
          <button class="btn-sm btn-outline btn-restaurar-tpl" title="Restaurar ponderaciones oficiales">Restaurar Regla</button>
          <button class="btn-sm btn-danger btn-quitar-calc" title="Quitar de cursando">&times;</button>
        </div>
      </div>

      <p class="calc-regla-ref"><strong>Ref. Oficial:</strong> ${ramo.regla}</p>

      <div class="calc-items-list">
        ${items
          .map((it, idx) => {
            const det = evalRes.detallesItems[idx];
            const subitems = Array.isArray(it.subitems) ? it.subitems : [];
            const tieneSub = subitems.length > 0;
            const cantVal = it.cantidad || 1;

            return `
              <div class="calc-cat-block" data-idx="${idx}">
                <div class="calc-row">
                  <input type="text" class="inp-item-nombre" value="${it.nombre}" placeholder="Nombre categoría" />
                  <div class="peso-wrapper">
                    <input type="text" inputmode="decimal" class="inp-item-peso" value="${it.peso}" title="Ponderación % de esta categoría" />
                    <span>%</span>
                  </div>
                  ${
                    tieneSub
                      ? `<div class="cat-prom-badge" style="grid-column: span 2;">
                           Prom: <strong>${det.promedioCategoria !== null ? det.promedioCategoria.toFixed(1) : "-"}</strong>
                         </div>`
                      : `<div class="cant-wrapper" title="Cantidad total de evaluaciones en esta categoría">
                           <span>Cant:</span>
                           <input type="number" min="1" max="20" class="inp-item-cant" value="${cantVal}" />
                         </div>
                         <input type="text" class="inp-item-notas" value="${it.notas}" placeholder="60, 55" />`
                  }
                  <button class="btn-sub-toggle btn-add-sub" title="Agregar sub-evaluación con peso propio">+Sub</button>
                  <button class="btn-del-row" title="Eliminar categoría">&times;</button>
                </div>

                ${
                  det.excesoNotas > 0
                    ? `<div class="sub-warn">Límite de Cant (${det.notasTotales}): se ignoraron las últimas ${det.excesoNotas} nota(s). Si hay más evaluaciones, sube Cant.</div>`
                    : ""
                }

                <div class="cat-resumen-linea">
                  <span>
                    Evaluadas: <strong>${det.notasIngresadas}/${det.notasTotales}</strong> ·
                    Promedio ítem: <strong>${det.promedioCategoria !== null ? det.promedioCategoria.toFixed(2) : "Sin notas"}</strong>
                  </span>
                  <span>Aporte acumulado: <strong>${det.aporteReal.toFixed(2)}</strong> / ${det.pesoMaximo} pts</span>
                </div>

                ${
                  tieneSub
                    ? `<div class="subitems-box">
                        ${subitems
                          .map(
                            (sub, sIdx) => `
                          <div class="sub-row" data-sidx="${sIdx}">
                            <span class="sub-arrow">&#8627;</span>
                            <input type="text" class="inp-sub-nombre" value="${sub.nombre}" placeholder="Sub-evaluación" />
                            <div class="peso-wrapper">
                              <input type="text" inputmode="decimal" class="inp-sub-peso" value="${sub.peso}" title="Peso % dentro de ${it.nombre}" />
                              <span>%</span>
                            </div>
                            <input type="text" inputmode="decimal" class="inp-sub-nota" value="${sub.nota}" placeholder="Nota" />
                            <button class="btn-del-sub" title="Eliminar sub-ítem">&times;</button>
                          </div>
                        `
                          )
                          .join("")}
                        ${
                          Math.abs(det.sumaSubPesos - 100) > 0.05
                            ? `<div class="sub-warn">Suma interna de ${it.nombre}: ${det.sumaSubPesos}% (debe sumar 100%)</div>`
                            : ""
                        }
                      </div>`
                    : ""
                }
              </div>
            `;
          })
          .join("")}
      </div>

      <div class="calc-row-add">
        <button class="btn-sm btn-outline btn-add-item">+ Agregar categoría</button>
        <span class="peso-total ${Math.abs(evalRes.sumaPesos - 100) > 0.05 ? "peso-warn" : ""}">
          Suma ponderaciones: ${evalRes.sumaPesos}%
        </span>
      </div>

      <div class="simulador-55-box">
        ${
          evalRes.pesoRestante > 0.01
            ? evalRes.notaNecesaria !== null
              ? `<strong>Simulador para aprobar con 55 (meta 54.5):</strong> Necesitas promediar <strong>${evalRes.notaNecesaria}</strong> en ${
                  evalRes.totalFaltantes === 1
                    ? `la <strong>1 evaluación restante</strong>`
                    : `las <strong>${evalRes.totalFaltantes} evaluaciones restantes</strong>`
                } (${evalRes.pesoRestante}% pendiente: ${resumenPendientesTxt}).`
              : `<strong>¡Ya tienes asegurado el 55!</strong> Incluso con un 0 en las ${evalRes.totalFaltantes} evaluaciones restantes (${evalRes.pesoRestante}%) apruebas.`
            : evalRes.aprobado
            ? `<strong>100% evaluado:</strong> Ramo aprobado con nota final <strong>${evalRes.nfRedondeada}</strong>.`
            : `<strong>100% evaluado bajo 55 (${evalRes.nfRedondeada}):</strong> Revisa si tienes derecho a Certamen Global según la regla del ramo.`
        }
      </div>

      <div class="calc-card-footer ${evalRes.aprobado ? "status-ok" : "status-reprobado"}">
        <div>
          <div>Nota Acumulada: <strong>${evalRes.nfExacta}</strong> &rarr; Nota Final: <strong class="nf-big">${evalRes.nfRedondeada}</strong></div>
          <small>${
            evalRes.aprobado
              ? "Cumple nota mínima (>= 55) para aprobar."
              : "Nota menor a 55: no se puede marcar como aprobado."
          }</small>
        </div>
        ${
          evalRes.aprobado
            ? `<button class="btn-success btn-guardar-nf">Aprobar con NF ${evalRes.nfRedondeada}</button>`
            : `<button class="btn-danger btn-guardar-reprobado" title="Guarda la nota < 55 y deja el ramo pendiente/reprobado">Registrar NF ${evalRes.nfRedondeada} (&lt; 55)</button>`
        }
      </div>
    `;

    card.querySelectorAll(".calc-cat-block").forEach((block) => {
      const idx = parseInt(block.getAttribute("data-idx"));

      block.querySelector(".inp-item-nombre").addEventListener("input", (e) => {
        calculadoras[sigla][idx].nombre = e.target.value;
        guardarTodo();
      });

      block.querySelector(".inp-item-peso").addEventListener("change", (e) => {
        calculadoras[sigla][idx].peso = parsePorcentaje(e.target.value);
        guardarTodo();
        renderCalculadoras();
      });

      const inpCant = block.querySelector(".inp-item-cant");
      if (inpCant) {
        inpCant.addEventListener("change", (e) => {
          const nuevaCant = Math.max(1, parseInt(e.target.value, 10) || 1);
          calculadoras[sigla][idx].cantidad = nuevaCant;

          const notasActuales = parseNotas(calculadoras[sigla][idx].notas);
          if (notasActuales.length > nuevaCant) {
            calculadoras[sigla][idx].notas = notasActuales.slice(0, nuevaCant).join(", ");
          }
          guardarTodo();
          renderCalculadoras();
        });
      }

      const inpNotas = block.querySelector(".inp-item-notas");
      if (inpNotas) {
        inpNotas.addEventListener("change", (e) => {
          const maxCant = Math.max(1, parseInt(calculadoras[sigla][idx].cantidad, 10) || 1);
          const notasArr = parseNotas(e.target.value);
          if (notasArr.length > maxCant) {
            alert(`Esta categoría tiene Cant = ${maxCant}. Solo se tomarán las primeras ${maxCant} notas (si hay más evaluaciones, aumenta Cant primero).`);
            calculadoras[sigla][idx].notas = notasArr.slice(0, maxCant).join(", ");
          } else {
            calculadoras[sigla][idx].notas = e.target.value;
          }
          guardarTodo();
          renderCalculadoras();
        });
      }

      block.querySelector(".btn-add-sub").addEventListener("click", () => {
        if (!Array.isArray(calculadoras[sigla][idx].subitems)) {
          calculadoras[sigla][idx].subitems = [];
        }
        calculadoras[sigla][idx].subitems.push({
          nombre: `Eval ${calculadoras[sigla][idx].subitems.length + 1}`,
          peso: 0,
          cantidad: 1,
          nota: ""
        });
        guardarTodo();
        renderCalculadoras();
      });

      block.querySelector(".btn-del-row").addEventListener("click", () => {
        calculadoras[sigla].splice(idx, 1);
        guardarTodo();
        renderCalculadoras();
      });

      block.querySelectorAll(".sub-row").forEach((sRow) => {
        const sIdx = parseInt(sRow.getAttribute("data-sidx"));
        sRow.querySelector(".inp-sub-nombre").addEventListener("input", (e) => {
          calculadoras[sigla][idx].subitems[sIdx].nombre = e.target.value;
          guardarTodo();
        });
        sRow.querySelector(".inp-sub-peso").addEventListener("change", (e) => {
          calculadoras[sigla][idx].subitems[sIdx].peso = parsePorcentaje(e.target.value);
          guardarTodo();
          renderCalculadoras();
        });
        sRow.querySelector(".inp-sub-nota").addEventListener("change", (e) => {
          calculadoras[sigla][idx].subitems[sIdx].nota = e.target.value;
          guardarTodo();
          renderCalculadoras();
        });
        sRow.querySelector(".btn-del-sub").addEventListener("click", () => {
          calculadoras[sigla][idx].subitems.splice(sIdx, 1);
          guardarTodo();
          renderCalculadoras();
        });
      });
    });

    card.querySelector(".btn-add-item").addEventListener("click", () => {
      calculadoras[sigla].push({ nombre: "Evaluación Extra", peso: 0, cantidad: 1, notas: "", subitems: [] });
      guardarTodo();
      renderCalculadoras();
    });

    card.querySelector(".btn-restaurar-tpl").addEventListener("click", () => {
      calculadoras[sigla] = obtenerPlantillaInicial(sigla);
      guardarTodo();
      renderCalculadoras();
    });

    card.querySelector(".btn-quitar-calc").addEventListener("click", () => {
      progreso[sigla] = { estado: "pendiente", nota: null };
      delete calculadoras[sigla];
      guardarTodo();
      renderMalla();
      renderCalculadoras();
    });

    const btnAprobar = card.querySelector(".btn-guardar-nf");
    if (btnAprobar) {
      btnAprobar.addEventListener("click", () => {
        progreso[sigla] = { estado: "aprobado", nota: evalRes.nfRedondeada };
        delete calculadoras[sigla];
        guardarTodo();
        renderMalla();
        actualizarEstadisticas();
        renderCalculadoras();
      });
    }

    const btnReprobar = card.querySelector(".btn-guardar-reprobado");
    if (btnReprobar) {
      btnReprobar.addEventListener("click", () => {
        progreso[sigla] = { estado: "pendiente", nota: evalRes.nfRedondeada };
        delete calculadoras[sigla];
        guardarTodo();
        renderMalla();
        actualizarEstadisticas();
        renderCalculadoras();
      });
    }

    cont.appendChild(card);
  });

  actualizarResumenSemestral(resultadosResumen);
}

function actualizarResumenSemestral(resultados) {
  const totalRamos = resultados.length;
  const totalSCT = resultados.reduce((acc, item) => acc + (item.ramo.sct || 0), 0);

  let sumaPonderadaSCT = 0;
  let sctConNota = 0;
  resultados.forEach(({ ramo, evalRes }) => {
    if (ramo.sct > 0 && evalRes.pesoEvaluado > 0) {
      sumaPonderadaSCT += evalRes.nfRedondeada * ramo.sct;
      sctConNota += ramo.sct;
    }
  });

  const pps = sctConNota > 0 ? (sumaPonderadaSCT / sctConNota).toFixed(1) : "0.0";

  document.getElementById("calc-total-ramos").textContent = totalRamos;
  document.getElementById("calc-total-sct").textContent = `${totalSCT} SCT`;
  document.getElementById("calc-pps").textContent = pps;
}

// =========================================================================
// APARTADO 3: HISTORIAL DE NOTAS POR RAMO Y PROMEDIO SEMESTRAL (PPS / PGA)
// =========================================================================
function renderHistorialNotas() {
  const cont = document.getElementById("historial-semestres-grid");
  cont.innerHTML = "";

  let totalConNota = 0;
  let sctConNotaGlobal = 0;
  let sumaGlobal = 0;

  for (let sem = 1; sem <= 10; sem++) {
    const ramosSem = asignaturas.filter((r) => r.semestre === sem);

    let sumaSem = 0;
    let sctSemConNota = 0;

    ramosSem.forEach((r) => {
      const nota = progreso[r.sigla]?.nota;
      if (nota !== null && nota !== undefined && r.sct > 0) {
        sumaSem += nota * r.sct;
        sctSemConNota += r.sct;
        sumaGlobal += nota * r.sct;
        sctConNotaGlobal += r.sct;
        totalConNota++;
      }
    });

    const ppsSem = sctSemConNota > 0 ? (sumaSem / sctSemConNota).toFixed(1) : "-";

    const card = document.createElement("div");
    card.className = "hist-sem-card";
    card.innerHTML = `
      <div class="hist-sem-header">
        <div>
          <h3>Semestre ${sem}</h3>
          <span class="muted">${ramosSem.length} asignaturas</span>
        </div>
        <div class="hist-pps-badge">
          <span>PPS Semestre</span>
          <strong>${ppsSem}</strong>
        </div>
      </div>
      <div class="hist-ramos-list">
        ${ramosSem
          .map((r) => {
            const info = progreso[r.sigla] || { estado: "pendiente", nota: null };
            const notaVal = info.nota !== null ? info.nota : "";
            return `
              <div class="hist-ramo-row">
                <div class="hist-ramo-info">
                  <span class="hist-sigla">${r.sigla}</span>
                  <span class="hist-nombre" title="${r.nombre}">${r.nombre}</span>
                </div>
                <span class="hist-sct">${r.sct} SCT</span>
                <span class="hist-estado-tag est-${info.estado}">${info.estado}</span>
                <input type="text" inputmode="numeric" class="inp-hist-nota" data-sigla="${r.sigla}" value="${notaVal}" placeholder="-" title="Nota final (0-100)" />
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    card.querySelectorAll(".inp-hist-nota").forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const sigla = e.target.getAttribute("data-sigla");
        const val = e.target.value.trim();
        if (val === "") {
          progreso[sigla].nota = null;
        } else {
          const num = parseInt(val, 10);
          if (!isNaN(num) && num >= 0 && num <= 100) {
            progreso[sigla].nota = num;
            if (num >= 55 && progreso[sigla].estado === "pendiente") {
              progreso[sigla].estado = "aprobado";
            }
          } else {
            alert("Ingresa una nota entera entre 0 y 100.");
          }
        }
        guardarTodo();
        renderMalla();
        actualizarEstadisticas();
        renderHistorialNotas();
      });
    });

    cont.appendChild(card);
  }

  const pga = sctConNotaGlobal > 0 ? (sumaGlobal / sctConNotaGlobal).toFixed(1) : "-";
  document.getElementById("hist-total-con-nota").textContent = totalConNota;
  document.getElementById("hist-sct-con-nota").textContent = `${sctConNotaGlobal} SCT`;
  document.getElementById("hist-pga").textContent = pga;
}

// =========================================================================
// APARTADO 4: REPOSITORIO GOOGLE DRIVE (SOLO LECTURA PÚBLICA)
// =========================================================================
function renderRepositorio() {
  const cont = document.getElementById("repo-grid");
  cont.innerHTML = "";

  const ramosDrive = asignaturas.filter((r) =>
    RAMOS_REPOSITORIO_DRIVE.includes(r.sigla)
  );

  ramosDrive.forEach((ramo) => {
    const linkOficial = (DRIVE_LINKS_OFICIALES[ramo.sigla] || "").trim();

    const card = document.createElement("div");
    card.className = "repo-card";

    card.innerHTML = `
      <div class="repo-card-top">
        <span class="modal-badge">${ramo.sigla}</span>
        <span class="muted">${ramo.semestre}° Semestre · ${ramo.sct} SCT</span>
      </div>
      <h3>${ramo.nombre}</h3>
      <p class="muted">Enunciados y rúbricas autorizadas por el cuerpo docente.</p>
      <div class="repo-card-footer">
        ${
          linkOficial
            ? `<a href="${linkOficial}" target="_blank" rel="noopener noreferrer" class="btn-success btn-open-drive">Abrir Carpeta en Google Drive &nearr;</a>`
            : `<button class="btn-outline btn-disabled-drive" disabled>Enlace de carpeta en preparación</button>`
        }
      </div>
    `;

    cont.appendChild(card);
  });
}

function configurarEventosGlobales() {
  document.getElementById("btn-sin-prereq").addEventListener("click", () => {
    asignaturas.forEach((r) => {
      if (!r.prerrequisitos || r.prerrequisitos.length === 0) {
        progreso[r.sigla].estado = "aprobado";
      }
    });
    sincronizarCalculadorasConCursando();
    renderMalla();
    actualizarEstadisticas();
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("¿Seguro que quieres reiniciar el avance de la malla?")) {
      asignaturas.forEach((r) => {
        progreso[r.sigla] = { estado: "pendiente", nota: null };
      });
      calculadoras = {};
      guardarTodo();
      renderMalla();
      actualizarEstadisticas();
      renderCalculadoras();
      renderHistorialNotas();
    }
  });

  document.getElementById("btn-guardar-nota-ficha").addEventListener("click", () => {
    if (!siglaModalActual) return;
    const val = document.getElementById("ficha-input-nota").value.trim();
    if (val === "") {
      progreso[siglaModalActual].nota = null;
    } else {
      const num = parseInt(val, 10);
      if (!isNaN(num) && num >= 0 && num <= 100) {
        progreso[siglaModalActual].nota = num;
        if (num >= 55) {
          progreso[siglaModalActual].estado = "aprobado";
        }
      } else {
        alert("Ingresa una nota entera entre 0 y 100.");
        return;
      }
    }
    guardarTodo();
    renderMalla();
    actualizarEstadisticas();
    renderHistorialNotas();
    document.getElementById("modal-ficha").classList.add("hidden");
  });

  const btnCopiarPlantilla = document.getElementById("btn-copiar-plantilla");
  if (btnCopiarPlantilla) {
    btnCopiarPlantilla.addEventListener("click", async () => {
      const texto = document.getElementById("texto-plantilla-profe").textContent;
      try {
        await navigator.clipboard.writeText(texto);
        const original = btnCopiarPlantilla.textContent;
        btnCopiarPlantilla.textContent = "✓ Plantilla copiada";
        setTimeout(() => {
          btnCopiarPlantilla.textContent = original;
        }, 2200);
      } catch {
        alert("No se pudo copiar automáticamente. Selecciona el texto y cópialo manualmente.");
      }
    });
  }

  document.getElementById("btn-cerrar-ficha").addEventListener("click", () => {
    document.getElementById("modal-ficha").classList.add("hidden");
  });
  document.getElementById("modal-ficha").addEventListener("click", (e) => {
    if (e.target.id === "modal-ficha") {
      document.getElementById("modal-ficha").classList.add("hidden");
    }
  });

  // Modal Contribuir y Sugerencias
  const modalContribuir = document.getElementById("modal-contribuir");
  const btnAbrirContribuir = document.getElementById("btn-abrir-contribuir");
  const btnCerrarContribuir = document.getElementById("btn-cerrar-contribuir");

  if (btnAbrirContribuir && modalContribuir) {
    btnAbrirContribuir.addEventListener("click", () => {
      modalContribuir.classList.remove("hidden");
    });
  }
  if (btnCerrarContribuir && modalContribuir) {
    btnCerrarContribuir.addEventListener("click", () => {
      modalContribuir.classList.add("hidden");
    });
  }
  if (modalContribuir) {
    modalContribuir.addEventListener("click", (e) => {
      if (e.target.id === "modal-contribuir") {
        modalContribuir.classList.add("hidden");
      }
    });
  }

  document.querySelectorAll("[data-tipo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tipo = btn.getAttribute("data-tipo");
      const sel = document.getElementById("sug-tipo");
      if (sel) sel.value = tipo;
      const txt = document.getElementById("sug-mensaje");
      if (txt) txt.focus();
    });
  });

  const formSugerencia = document.getElementById("form-sugerencia");
  if (formSugerencia) {
    formSugerencia.addEventListener("submit", (e) => {
      e.preventDefault();
      const tipo = document.getElementById("sug-tipo").value;
      const ramo = document.getElementById("sug-ramo").value.trim();
      const mensaje = document.getElementById("sug-mensaje").value.trim();
      if (!mensaje) return;

      const asunto = `[Portal ELO USM] ${tipo}${ramo ? " - " + ramo : ""}`;
      const cuerpo = `Tipo: ${tipo}\nAsignatura: ${ramo || "General"}\n\nDetalle:\n${mensaje}\n\nEnviado desde Portal Ingeniería Civil Electrónica USM`;
      window.location.href = `mailto:fvalenciag@usm.cl?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
    });
  }

  const btnCopiarSug = document.getElementById("btn-copiar-sugerencia");
  if (btnCopiarSug) {
    btnCopiarSug.addEventListener("click", async () => {
      const tipo = document.getElementById("sug-tipo").value;
      const ramo = document.getElementById("sug-ramo").value.trim();
      const mensaje = document.getElementById("sug-mensaje").value.trim();
      const textoCompleto = `Para: fvalenciag@usm.cl\nAsunto: [Portal ELO USM] ${tipo}${ramo ? " - " + ramo : ""}\n\n${mensaje}`;
      try {
        await navigator.clipboard.writeText(textoCompleto);
        const orig = btnCopiarSug.textContent;
        btnCopiarSug.textContent = "✓ Copiado";
        setTimeout(() => {
          btnCopiarSug.textContent = orig;
        }, 2000);
      } catch {
        alert("No se pudo copiar automáticamente.");
      }
    });
  }
}