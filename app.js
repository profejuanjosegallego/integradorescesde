// 🔐 PON AQUÍ TU API KEY
const GEMINI_API_KEY = "AIzaSyDyizB6kTRbFlp7qY-I_2PZEV0exee8N-Q";

// cargar integradores guardados
let integradores = JSON.parse(sessionStorage.getItem("integradoresDocentes") || "[]");
pintarTabla();

document.getElementById("btnGenerar").addEventListener("click", interpretarConIA);

async function interpretarConIA() {
  const contexto = document.getElementById("intContexto").value.trim();
  const resultado = document.getElementById("intResultado").value.trim();
  const semana = document.getElementById("intSemana").value;

  const materiasSel = [];
  if (document.getElementById("mReact").checked) materiasSel.push("React");
  if (document.getElementById("mSpring").checked) materiasSel.push("Spring Boot");
  if (document.getElementById("mPython").checked) materiasSel.push("Nuevas Tecnologías (Python–Pandas)");

  const estado = document.getElementById("iaStatus");
  if (estado) estado.textContent = "Consultando IA...";

  if (!contexto || !resultado || materiasSel.length === 0) {
    if (estado) estado.textContent = "Falta contexto, resultado o materias 😅";
    return;
  }

  // prompt: ahora pedimos que la IA invente nombre y descripción
  const prompt = `
Eres un coordinador académico experto en proyectos integradores para formación técnica/laboral en desarrollo de software.
A partir de la información del docente debes:
1. Detectar una temática adecuada al grupo (educativo, salud, cultura, cómics, deportes, emprendimiento, gestión académica, ciudadanía) según el CONTEXTO.
2. Ajustar el proyecto a las MATERIAS seleccionadas.
3. Proponer el modelo de datos mínimo para el backend.

Devuelve SOLO JSON válido, sin \`\`\` ni texto adicional.
Usa este esquema EXACTO:

{
  "temaDetectado": "nombre de la temática que escogiste (ej. salud escolar, gestor académico, biblioteca de cómics)",
  "nombreProyecto": "título corto y atractivo alineado con el tema",
  "descripcionProyecto": "2-3 frases que expliquen el reto, para qué sirve y quién lo usaría",
  "resumen": "mensaje breve y positivo para docentes",
  "oportunidades": ["...", "..."],
  "tablasBackend": [
    {
      "nombre": "Entidad",
      "descripcion": "qué guarda",
      "camposClave": ["...", "..."],
      "relaciones": ["1..N con ...", "N..1 con ..."]
    }
  ],
  "momentos": [
    {
      "momento": 1,
      "descripcion": "qué se deja listo en diseño",
      "entregables": ["...","..."]
    },
    {
      "momento": 2,
      "descripcion": "qué se simula / lógica",
      "entregables": ["...","..."]
    },
    {
      "momento": 3,
      "descripcion": "qué se integra con el back real",
      "entregables": ["...","..."]
    }
  ]
}

Reglas fijas institucionales:
- Momento 1 (diseño): en front se deja lista la UX/UI, estilos y formularios basados en los datos del back; en back se tienen listas las ENTIDADES, conexión a BD y repositorios con consultas personalizadas.
- Momento 2 (simulación): en front se simula con json-server y se crean services con fetch; en back ya están DTO, mappers, servicios y controladores.
- Momento 3 (integración): en back se prueban endpoints, se documenta y se pasa al front; en front se reemplaza el mock por el API real.

Contexto del docente:
- Contexto del grupo: ${contexto}
- Resultado esperado: ${resultado}
- Materias seleccionadas: ${materiasSel.join(", ")}
- Semana objetivo: ${semana}

Si el grupo es muy básico o viene de media técnica, prefiere temas educativos sencillos (control de asistencias, biblioteca, bienestar estudiantil).
Si el grupo tiene React + Spring Boot marca como prioridad entidades que se puedan listar y filtrar.
`.trim();


  try {
    const resp = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + GEMINI_API_KEY,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await resp.json();
    let txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // limpiar si vino con ```json
    let limpio = txt.trim();
    if (limpio.startsWith("```")) {
      limpio = limpio.replace(/```json/i, "").replace(/```/g, "").trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(limpio);
    } catch (e) {
      parsed = {
        nombreProyecto: "Proyecto sin nombre (IA habló de más)",
        descripcionProyecto: "",
        resumen: limpio,
        oportunidades: [],
        momentos: []
      };
    }

    // guardar lo que devolvió la IA
    integradores.push({
      nombre: parsed.nombreProyecto || "Integrador generado",
      materias: materiasSel,
      semana
    });
    sessionStorage.setItem("integradoresDocentes", JSON.stringify(integradores));
    pintarTabla();

    pintarResultado(parsed);

    if (estado) estado.textContent = "Plan generado ✅";
  } catch (error) {
    console.error(error);
    if (estado) estado.textContent = "Error consultando IA";
  }
}

// pinta card de resultado IA
function pintarResultado(parsed) {
  const card = document.getElementById("iaCard");
  const nombreEl = document.getElementById("iaNombreProyecto");
  const descEl = document.getElementById("iaDescripcionProyecto");
  const resEl = document.getElementById("iaResumen");
  const oppEl = document.getElementById("iaOportunidades");
  const momEl = document.getElementById("iaMomentos");

  if (nombreEl) nombreEl.textContent = parsed.nombreProyecto || "Proyecto generado por IA";
  if (descEl) descEl.textContent = (parsed.descripcionProyecto || "").replace(/\*\*/g, "");
  if (resEl) {
    resEl.innerHTML = `
      <strong>Descripción general:</strong><br>
      ${ (parsed.resumen || "").replace(/\*\*/g, "").trim() }
    `;
  }

  if (oppEl) {
    oppEl.innerHTML = "";
    (parsed.oportunidades || []).forEach((o) => {
      const li = document.createElement("li");
      li.textContent = o.replace(/\*\*/g, "");
      oppEl.appendChild(li);
    });
  }

  if (momEl) {
    momEl.innerHTML = "";
    (parsed.momentos || []).forEach((m) => {
      const col = document.createElement("div");
      col.className = "col-md-4";
      col.innerHTML = `
        <div class="border rounded p-3 h-100 bg-white">
          <span class="badge bg-primary mb-2">Momento ${m.momento ?? "?"}</span>
          <p class="small mb-2">${(m.descripcion || "").replace(/\*\*/g, "")}</p>
          <p class="small fw-semibold mb-1">Entregables:</p>
          <ul class="small mb-0">
            ${(m.entregables || [])
              .slice(0, 4)
              .map(e => `<li>${e.replace(/\*\*/g, "")}</li>`)
              .join("")}
          </ul>
        </div>
      `;
      momEl.appendChild(col);
    });
  }

  if (card) card.classList.remove("d-none");
}

// tabla de integradores guardados
function pintarTabla() {
  const tbody = document.getElementById("tbodyIntegradores");
  if (!tbody) return;
  tbody.innerHTML = "";

  integradores.forEach((it) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${it.nombre}</td>
      <td>${(it.materias || []).join(", ")}</td>
      <td>${it.semana}</td>
    `;
    tbody.appendChild(tr);
  });
}