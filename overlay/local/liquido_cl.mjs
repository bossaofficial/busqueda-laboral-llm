#!/usr/bin/env node
// Conversión sueldo bruto (imponible) <-> líquido mensual en Chile, trabajador dependiente.
// Uso:
//   node local/liquido_cl.mjs 2600000 --bruto            # bruto imponible -> líquido
//   node local/liquido_cl.mjs 2000000 --liquido          # líquido objetivo -> bruto necesario
//   Opciones: --afp <uno (defecto)|modelo|planvital|habitat|capital|cuprum|provida|promedio> --plazo-fijo
//             --isapre-uf <UF del plan> --no-imponible <CLP colación+movilización>
//             --base-con-gratificacion  (el monto es sueldo base; suma gratificación art. 50 con tope)
// UF y UTM se leen de mindicador.cl; si no hay red se usan los valores de respaldo de PARAMS.
// Verificar PARAMS cada año (topes: Superintendencia de Pensiones; IMM: ley vigente; comisiones: spensiones.cl).

const PARAMS = {
  año: 2026,
  tope_afp_salud_uf: 90.0,      // desde remuneraciones de feb-2026
  tope_cesantia_uf: 135.2,
  imm: 553553,                  // Ley 21.830, desde 01-05-2026
  respaldo: { uf: 40828.47, utm: 71649, fecha: '2026-07' },
  cotiz_afp: 0.10,
  salud: 0.07,
  cesantia_indefinido: 0.006,
  comision_afp: { uno: 0.0046, modelo: 0.0058, planvital: 0.0116, habitat: 0.0127, capital: 0.0144, cuprum: 0.0144, provida: 0.0145, promedio: 0.0111 },
  // Impuesto Único de Segunda Categoría, tramos mensuales en UTM (límite superior, tasa marginal)
  tramos_utm: [[13.5, 0], [30, 0.04], [50, 0.08], [70, 0.135], [90, 0.23], [120, 0.304], [310, 0.35], [Infinity, 0.40]],
};

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const monto = Number(String(args[0] || '').replace(/[.\s$]/g, ''));
if (!monto) { console.log('Uso: node local/liquido_cl.mjs <monto> [--bruto|--liquido] [--afp modelo] [--plazo-fijo] [--isapre-uf 4.5] [--no-imponible 120000] [--base-con-gratificacion]'); process.exit(1); }

async function indicadores() {
  try {
    const r = await fetch('https://mindicador.cl/api', { signal: AbortSignal.timeout(6000) });
    const j = await r.json();
    return { uf: j.uf.valor, utm: j.utm.valor, fuente: `mindicador.cl ${String(j.uf.fecha).slice(0, 10)}` };
  } catch { return { ...PARAMS.respaldo, fuente: `respaldo ${PARAMS.respaldo.fecha}` }; }
}

function calcular(imponible, ind, o) {
  const topeAfp = PARAMS.tope_afp_salud_uf * ind.uf;
  const topeCes = PARAMS.tope_cesantia_uf * ind.uf;
  const baseAfp = Math.min(imponible, topeAfp);
  const afp = baseAfp * (PARAMS.cotiz_afp + o.comision);
  const salud7 = baseAfp * PARAMS.salud;
  const salud = o.isapreUf ? Math.max(salud7, o.isapreUf * ind.uf) : salud7;
  const cesantia = o.plazoFijo ? 0 : Math.min(imponible, topeCes) * PARAMS.cesantia_indefinido;
  const baseTrib = Math.max(0, imponible - afp - Math.min(salud, salud7) - cesantia);
  let impuesto = 0, prev = 0;
  for (const [lim, tasa] of PARAMS.tramos_utm) {
    const hasta = lim * ind.utm;
    if (baseTrib > prev) impuesto += (Math.min(baseTrib, hasta) - prev) * tasa;
    prev = hasta;
  }
  const liquido = imponible - afp - salud - cesantia - impuesto + o.noImponible;
  return { imponible, afp, salud, cesantia, baseTrib, impuesto, noImponible: o.noImponible, liquido };
}

const ind = await indicadores();
const afpNombre = opt('--afp', 'uno'); // AFP UNO: adjudicataria de nuevos afiliados oct-2025 a sep-2027 (0,46%)
const o = {
  comision: PARAMS.comision_afp[afpNombre] ?? PARAMS.comision_afp.promedio,
  plazoFijo: flag('--plazo-fijo'),
  isapreUf: Number(opt('--isapre-uf', 0)) || 0,
  noImponible: Number(opt('--no-imponible', 0)) || 0,
};
const gratTope = (4.75 * PARAMS.imm) / 12;
const imponibleDesde = (x) => flag('--base-con-gratificacion') ? x + Math.min(0.25 * x, gratTope) : x;

let r;
if (flag('--liquido')) {
  let lo = monto * 0.5, hi = monto * 3;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; (calcular(imponibleDesde(mid), ind, o).liquido < monto ? (lo = mid) : (hi = mid)); }
  r = calcular(imponibleDesde(hi), ind, o);
  r.montoEntrada = hi;
} else {
  r = calcular(imponibleDesde(monto), ind, o);
  r.montoEntrada = monto;
}
const f = (n) => '$' + Math.round(n).toLocaleString('es-CL');
console.log(`Indicadores: UF ${f(ind.uf)} · UTM ${f(ind.utm)} (${ind.fuente}) · AFP ${afpNombre} · ${o.plazoFijo ? 'plazo fijo' : 'indefinido'}`);
if (flag('--base-con-gratificacion')) console.log(`Sueldo base: ${f(r.montoEntrada)} + gratificación art. 50 (tope mensual ${f(gratTope)})`);
console.log(`Imponible bruto:   ${f(r.imponible)}`);
console.log(`AFP:              -${f(r.afp)}`);
console.log(`Salud:            -${f(r.salud)}`);
console.log(`Seguro cesantía:  -${f(r.cesantia)}`);
console.log(`Impuesto único:   -${f(r.impuesto)}  (base tributable ${f(r.baseTrib)})`);
if (r.noImponible) console.log(`No imponible:     +${f(r.noImponible)}`);
console.log(`LÍQUIDO MENSUAL:   ${f(r.liquido)}`);
