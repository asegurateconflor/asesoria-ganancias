
(function () {
  "use strict";

  const PERIODOS = {
    "2026_S1": {
      nombre: "enero-junio 2026",
      estado: "Valores vigentes publicados para enero-junio 2026.",
      placeholder: 3000046,
      sac: 3000046,
      gananciaNoImponible: 5151802.50,
      deduccionEspecial: 24728652.02,
      deduccionEspecialAdicional: 2060721.00,
      conyuge: 4851964.66,
      hijo: 2446863.48,
      hijoDiscapacidad: 4893726.96,
      topeSeguroVida: 753472.14,
      topeServicioDomestico: 5151802.50,
      topeInteresesHipotecarios: 20000,
      topeSepelio: 996.23,
      escala: [
        { desde: 0, hasta: 2000030.09, fijo: 0, porcentaje: 0.05, excedente: 0 },
        { desde: 2000030.09, hasta: 4000060.17, fijo: 100001.50, porcentaje: 0.09, excedente: 2000030.09 },
        { desde: 4000060.17, hasta: 6000090.26, fijo: 280004.21, porcentaje: 0.12, excedente: 4000060.17 },
        { desde: 6000090.26, hasta: 9000135.40, fijo: 520007.82, porcentaje: 0.15, excedente: 6000090.26 },
        { desde: 9000135.40, hasta: 18000270.80, fijo: 970014.59, porcentaje: 0.19, excedente: 9000135.40 },
        { desde: 18000270.80, hasta: 27000406.20, fijo: 2680040.32, porcentaje: 0.23, excedente: 18000270.80 },
        { desde: 27000406.20, hasta: 40500609.30, fijo: 4750071.46, porcentaje: 0.27, excedente: 27000406.20 },
        { desde: 40500609.30, hasta: 54000812.39, fijo: 8395626.30, porcentaje: 0.31, excedente: 40500609.30 },
        { desde: 54000812.39, hasta: 60750913.96, fijo: 12580689.26, porcentaje: 0.35, excedente: 54000812.39 },
        { desde: 60750913.96, hasta: Infinity, fijo: 14943824.31, porcentaje: 0.35, excedente: 60750913.96 }
      ]
    },
    "2026_S2": {
      nombre: "julio-diciembre 2026",
      estado: "Preparado para actualizar cuando ARCA publique los valores oficiales.",
      escala: []
    }
  };

  const CONFIG = {
    pinInterno: "1234",
    whatsappFlor: "5491150607586",
    formspree: "https://formspree.io/f/mojblylz"
  };

  const STORAGE_KEY = "acf_ganancias_funcional_v2";
  const $ = (id) => document.getElementById(id);

  const campos = [
    "periodo", "nombre", "apellido", "whatsapp", "pin", "sueldoBruto", "sac",
    "retenciones", "aportesObligatorios", "hijos", "conyuge", "seguroVida",
    "alquiler", "prepaga", "servicioDomestico", "honorariosMedicos", "gastosEducativos", "donaciones", "interesesHipotecarios", "sepelio", "bonos", "hijosDiscapacidad"
  ];

  const camposMoneda = [
    "sueldoBruto", "sac", "retenciones", "aportesObligatorios",
    "seguroVida", "alquiler", "prepaga", "servicioDomestico", "honorariosMedicos", "gastosEducativos", "donaciones", "interesesHipotecarios", "sepelio", "bonos", "hijosDiscapacidad"
  ];

  let sacEditadoManual = false;
  let aportesEditadoManual = false;
  let actualizandoAutomaticos = false;

  function soloNumeros(valor) {
    return String(valor || "").replace(/\D/g, "");
  }

  function aNumero(valor) {
    const limpio = soloNumeros(valor);
    return limpio ? Number(limpio) : 0;
  }

  function formatoMiles(valor) {
    const numero = soloNumeros(valor);
    if (!numero) return "";
    return Number(numero).toLocaleString("es-AR");
  }

  function setValue(id, value) {
    const el = $(id);
    if (el) el.value = value;
  }

  function moneda(valor) {
    return "$ " + Math.round(Number(valor) || 0).toLocaleString("es-AR");
  }

  function periodoActual() {
    return PERIODOS[$("periodo")?.value] || PERIODOS["2026_S1"];
  }

  function guardarDatos() {
    const data = {};
    campos.forEach((id) => {
      const el = $(id);
      if (el) data[id] = el.value;
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function cargarDatosGuardados() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      Object.entries(data).forEach(([id, value]) => {
        const el = $(id);
        if (el && value !== undefined) el.value = value;
      });
    } catch (_) {}
  }

  function actualizarAutomaticosDesdeSueldo() {
    if (actualizandoAutomaticos) return;
    actualizandoAutomaticos = true;

    const sueldoBruto = aNumero($("sueldoBruto")?.value);
    if (sueldoBruto > 0) {
      const sacEstimado = sueldoBruto;
      const ingresoBrutoAnualEstimado = (sueldoBruto * 12) + sacEstimado;
      const aportesEstimados = ingresoBrutoAnualEstimado * 0.17;

      if (!sacEditadoManual) setValue("sac", formatoMiles(Math.round(sacEstimado)));
      if (!aportesEditadoManual) setValue("aportesObligatorios", formatoMiles(Math.round(aportesEstimados)));
    }

    actualizandoAutomaticos = false;
    guardarDatos();
  }

  function aplicarPeriodo(resetValores = false) {
    const p = periodoActual();
    const nota = $("periodoNota");
    if (nota) nota.textContent = p.estado || "";

    if (resetValores && p.placeholder) {
      setValue("sueldoBruto", formatoMiles(p.placeholder));
      sacEditadoManual = false;
      aportesEditadoManual = false;
      actualizarAutomaticosDesdeSueldo();
    }

    guardarDatos();
  }

  function impuestoPorEscala(baseImponible, escala) {
    if (baseImponible <= 0 || !escala || !escala.length) return 0;
    const tramo = escala.find(t => baseImponible > t.desde && baseImponible <= t.hasta) || escala[escala.length - 1];
    return tramo.fijo + ((baseImponible - tramo.excedente) * tramo.porcentaje);
  }

  function validarLead() {
    const pin = $("pin")?.value.trim();
    if (pin === CONFIG.pinInterno) return { ok: true };

    const nombre = $("nombre")?.value.trim();
    const apellido = $("apellido")?.value.trim();
    const whatsapp = $("whatsapp")?.value.trim();

    if (!nombre || !apellido || !whatsapp) {
      return { ok: false, mensaje: "Para ver tu estimación, completá nombre, apellido y WhatsApp." };
    }

    if (soloNumeros(whatsapp).length < 8) {
      return { ok: false, mensaje: "Revisá el número de WhatsApp para poder continuar." };
    }

    return { ok: true };
  }

  async function enviarLeadFormspree(datos) {
    try {
      await fetch(CONFIG.formspree, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(datos)
      });
    } catch (error) {
      console.warn("No se pudo enviar a Formspree", error);
    }
  }

  function calcular() {
    const error = $("error");
    if (error) error.textContent = "";
    guardarDatos();

    const acceso = validarLead();
    if (!acceso.ok) {
      if (error) error.textContent = acceso.mensaje;
      $("resultado")?.classList.add("hidden");
      return;
    }

    if ($("periodo")?.value === "2026_S2") {
      if (error) error.textContent = "El segundo semestre 2026 todavía no tiene valores oficiales publicados por ARCA.";
      $("resultado")?.classList.add("hidden");
      return;
    }

    const p = periodoActual();

    const sueldoBruto = aNumero($("sueldoBruto")?.value);
    const sac = aNumero($("sac")?.value);
    const retenciones = aNumero($("retenciones")?.value);
    const aportesObligatorios = aNumero($("aportesObligatorios")?.value);
    const hijos = Number($("hijos")?.value || 0);
    const tieneConyuge = $("conyuge")?.value === "si";

    const ingresoBrutoAnual = (sueldoBruto * 12) + sac + bonos;
    const gananciaNetaAntesDeducciones = Math.max(0, ingresoBrutoAnual - aportesObligatorios);

    const seguroVida = Math.min(aNumero($("seguroVida")?.value), p.topeSeguroVida);
    const alquilerInformado = aNumero($("alquiler")?.value);
    const alquiler = Math.min(alquilerInformado * 0.40, p.gananciaNoImponible);
    const prepagaInformada = aNumero($("prepaga")?.value);
    const prepaga = Math.min(prepagaInformada, gananciaNetaAntesDeducciones * 0.05);
    const servicioDomestico = Math.min(aNumero($("servicioDomestico", "honorariosMedicos", "gastosEducativos", "donaciones", "interesesHipotecarios", "sepelio", "bonos", "hijosDiscapacidad")?.value), p.topeServicioDomestico);

    const deduccionesPersonales =
      p.gananciaNoImponible +
      p.deduccionEspecial +
      (p.deduccionEspecialAdicional || 0) +
      (tieneConyuge ? p.conyuge : 0) +
      (hijos * p.hijo) + (hijosDiscapacidad * p.hijoDiscapacidad);

    const deduccionesCargadas =
      seguroVida +
      alquiler +
      prepaga +
      servicioDomestico +
      honorariosMedicos +
      gastosEducativos +
      donaciones +
      interesesHipotecarios +
      sepelio;
    const totalDeducciones = deduccionesPersonales + deduccionesCargadas;

    const baseImponible = Math.max(0, gananciaNetaAntesDeducciones - totalDeducciones);
    const impuestoAnual = impuestoPorEscala(baseImponible, p.escala);
    const saldoEstimado = Math.max(0, impuestoAnual - retenciones);
    const retencionMensual = saldoEstimado / 12;

    if ($("impuestoAnual")) $("impuestoAnual").textContent = moneda(impuestoAnual);
    if ($("retencionMensual")) $("retencionMensual").textContent = moneda(retencionMensual);
    if ($("deduccionesCargadas")) $("deduccionesCargadas").textContent = moneda(deduccionesCargadas);
    if ($("baseImponible")) $("baseImponible").textContent = moneda(baseImponible);

    if ($("resultadoTitulo")) {
      $("resultadoTitulo").textContent = impuestoAnual <= 0
        ? "Hoy no estarías alcanzado/a"
        : "Podrías estar pagando Ganancias";
    }

    if ($("resultadoTexto")) {
      $("resultadoTexto").textContent = impuestoAnual <= 0
        ? "Con los datos cargados, no aparece impuesto estimado a pagar para este período."
        : `Para tu caso, el impuesto anual estimado es ${moneda(impuestoAnual)}.`;
    }

    enviarLeadFormspree({
      nombre: $("nombre")?.value || "",
      apellido: $("apellido")?.value || "",
      whatsapp: $("whatsapp")?.value || "",
      periodo: p.nombre,
      sueldoBruto: $("sueldoBruto")?.value || "",
      sacAnual: $("sac")?.value || "",
      aportesObligatorios: $("aportesObligatorios")?.value || "",
      hijos: $("hijos")?.value || "",
      conyuge: $("conyuge")?.value || "",
      deduccionesComputadas: moneda(deduccionesCargadas),
      baseImponible: moneda(baseImponible),
      impuestoEstimado: moneda(impuestoAnual),
      fecha: new Date().toLocaleString("es-AR")
    });

    const mensaje = encodeURIComponent(
      `Hola Flor, usé la calculadora de Ganancias para ${p.nombre} y quiero revisar mi caso. Mi impuesto anual estimado fue ${moneda(impuestoAnual)}.`
    );

    if ($("whatsappBtn")) $("whatsappBtn").href = `https://wa.me/${CONFIG.whatsappFlor}?text=${mensaje}`;
    $("resultado")?.classList.remove("hidden");
    $("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function iniciar() {
    cargarDatosGuardados();

    camposMoneda.forEach((id) => {
      const input = $(id);
      if (!input) return;

      input.type = "text";
      input.inputMode = "numeric";
      input.value = formatoMiles(input.value);

      input.addEventListener("input", () => {
        const posFinal = input.value.length;
        input.value = formatoMiles(input.value);
        try { input.setSelectionRange(input.value.length, input.value.length); } catch (_) {}
        guardarDatos();
      });
    });

    campos.forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("change", guardarDatos);
    });

    $("sac")?.addEventListener("input", () => { if (!actualizandoAutomaticos) sacEditadoManual = true; });
    $("aportesObligatorios")?.addEventListener("input", () => { if (!actualizandoAutomaticos) aportesEditadoManual = true; });
    $("sueldoBruto")?.addEventListener("input", actualizarAutomaticosDesdeSueldo);
    $("periodo")?.addEventListener("change", () => aplicarPeriodo(true));

    const boton = $("calcularBtn");
    if (boton) {
      boton.type = "button";
      boton.addEventListener("click", calcular);
    } else {
      console.error("No se encontró el botón calcularBtn");
    }

    aplicarPeriodo(false);
    if (!$("aportesObligatorios")?.value || $("aportesObligatorios")?.value === "0") {
      actualizarAutomaticosDesdeSueldo();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
