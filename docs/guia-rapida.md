# Guía rápida de uso

Base: career-ops (MIT, de santifer) + esta capa (agentes por modelo, parsers locales, reglas de uso). Nada se envía sin que la persona usuaria presione Enviar.

## Uso diario (~15 min)
```
cd <ruta-a-tu-instalacion-de-career-ops>
claude
```
Escribe `hoy`. Si programaste un escaneo matinal (Programador de tareas, 0 tokens), ya corrió; Claude hace triage de lo nuevo, muestra el top 3 y, para la que elijas, evalúa → CV PDF → respuestas.

## Semanal (domingo)
`semana` → embudo, follow-ups, 3 contactos nuevos en empresas prioritarias, patrones.

## Rutinas propias (modes/_custom.md)
| Comando | Qué hace |
|---|---|
| `hoy` | triage + top 3 + postulación asistida |
| `semana` | métricas, follow-ups, contactos |
| `oculto <empresa>` | señales de contratación no publicada + mensaje de contacto (borrador) |
| `decidir` | compara ofertas (líquido, crecimiento, exposición, estilo de vida, BATNA) |
| `negociar <oferta>` | offer-prep + guiones + conversión bruto↔líquido |

## Modelos (automático)
Sesión en Sonnet. Claude delega solo: preselección → Haiku (`preseleccion`); empresas prioritarias, negociación, decisiones y entrevistas → Opus (`estratega`, `redactor-premium`). Reglas en `modes/_custom.md` → "Ruteo de modelos". No necesitas usar `/model`.

## Modos de career-ops más útiles
`/career-ops <url o texto de la oferta>` (pipeline completo) · `pipeline` · `oferta` · `pdf` · `cover` · `email` · `contacto` · `followup` · `interview-prep` · `interview/practice` · `interview/debrief` · `offer-prep` · `ofertas` · `patterns` · `gambit` · `upskill` · `update`

## Comandos sin tokens (PowerShell, dentro de career-ops)
```
node scan.mjs                         # escanear portales ahora
node scan.mjs --dry-run --company BHP # probar una empresa
node stats.mjs                        # embudo y métricas
node tracker.mjs                      # tracker
node local/liquido_cl.mjs 2600000 --bruto
node local/liquido_cl.mjs 2000000 --liquido --afp modelo
node discover-ats.mjs "Nombre Empresa"   # detectar el portal de una empresa nueva
node verify-portals.mjs               # revisar portales caídos
```

## Dónde está cada cosa
| Archivo | Para qué |
|---|---|
| `cv.md` | CV maestro (fuente de verdad) |
| `article-digest.md` | logros con cifras (única fuente de números) |
| `config/profile.yml` | identidad, arquetipos, sueldo, ubicación |
| `config/cv-facts.json` | cifras permitidas y frases prohibidas |
| `modes/_profile.md` | narrativa, guiones de negociación |
| `modes/_brief.md` | perfil compacto para el triage barato |
| `modes/_custom.md` | reglas de la casa y rutinas |
| `portals.yml` | empresas y portales escaneados |
| `local/` | parsers propios: JobSpy (LinkedIn/Indeed), SuccessFactors con filtro Chile, calculadora de líquido |
| `data/` | tracker, bandeja, historial (privado, no se versiona) |
| `output/` | CVs y cartas generados |

## Pendientes opcionales
- Alertas de Laborum/Trabajando/Computrabajo por correo → plugin Gmail (OAuth gratuito): ver `plugins/gmail/skill.md`.
- Abrir países fuera de Chile: agregar el país en `location_filter.allow` de `portals.yml`.
- Actualizar career-ops: dentro de Claude, `/career-ops update` (respeta tus archivos).
