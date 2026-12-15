# Rate Lab

[English](README.md) · [Descargar el visor](https://github.com/alexlazk/knolo-rate-lab/raw/refs/heads/main/demo/Rate-Lab.html) · [Huellas y resultados](evidence/README.md) · [Pruebas para agentes](examples/README.md)

En el centro ficticio Faro, la tasa de finalización bajó del **82 % al 67 %**. ¿Mejoraron los dos cursos? La respuesta cambia según el informe consultado. Las seis consultas pasan la verificación de Knolo.

![El primer informe indica que ambos cursos mejoraron. La corrección muestra que empeoraron. Los totales no permiten distinguir ambos casos.](demo/preview-es.svg)

**Pruébalo sin conexión.** Guarda [Rate-Lab.html](https://github.com/alexlazk/knolo-rate-lab/raw/refs/heads/main/demo/Rate-Lab.html), ábrelo en un navegador y pulsa **ES**. Alterna entre **Original**, **Corrección** y **Solo totales**. Mueve el control para cambiar la distribución de inscripciones. En **Ver recibo** puedes consultar las filas de origen o probar un recibo de otra versión. El archivo contiene los datos y el verificador. Funciona sin servidor, modelo ni cuenta.

## Qué ocurre con las tasas

| Informe | ¿Subieron ambas? | Distribución fija (pp) | Resto (pp) | Huella y resultados |
| --- | --- | ---: | ---: | --- |
| [Original](source/first/ledger.md) | Sí | +6 | −21 | [huella](evidence/first/pin.json) · [EN](evidence/first/en.output.json) · [ES](evidence/first/es.output.json) |
| [Corrección](source/revised/ledger.md) | No | −8.5 | −6.5 | [huella](evidence/revised/pin.json) · [EN](evidence/revised/en.output.json) · [ES](evidence/revised/es.output.json) |
| [Solo totales](source/totals/ledger.md) | Indeterminado | — | — | [huella](evidence/totals/pin.json) · [EN](evidence/totals/en.output.json) · [ES](evidence/totals/es.output.json) |

En el primer informe, Introducción pasa del 90 % al 95 % y Taller del 50 % al 60 %. Taller tiene la tasa más baja y recibe más inscripciones en el segundo periodo. Al mantener la distribución inicial del 80 % y el 20 %, obtenemos `0.8 × 95 % + 0.2 × 60 % = 88 %`. La mejora es de 6 puntos porcentuales y el cambio de distribución aporta −21. La caída global es de 15 puntos. Es un ejemplo de la paradoja de Simpson.

**La corrección es la versión vigente.** Se reasignaron 40 inscripciones, 29 de ellas completadas. Ahora bajan ambas tasas por curso. El extracto con solo los totales encaja con los dos informes. Según la [regla RL1](source/method.md), sin el desglose debemos indicar que faltan datos. Las cifras son ficticias y no permiten atribuir los cambios a la enseñanza.

## Reproducir las pruebas

Usa Node.js 22.14 o posterior y npm desde la raíz del proyecto. Tras instalar las dependencias, las pruebas se ejecutan sin conexión.

~~~sh
npm ci --ignore-scripts
npm test
npm run verify
npm run replay
npm run demo
~~~

- `test` comprueba los resultados en ambos idiomas, los recibos intercambiados, los datos faltantes y 6,561 pares de tablas pequeñas.
- `verify` ejecuta `knolo receipt verify` y `knolo receipt cite` para los seis recibos y compara las salidas completas.
- `replay` reconstruye los tres archivos, los monta con MCP y repite las consultas. Para conservar los recibos nuevos, usa `npm run replay -- nueva-ejecucion` con un directorio que aún no exista.
- `demo` genera `rate-lab-es.html` y `rate-lab.html` en la raíz. El botón de idioma cambia la consulta verificada que respalda la vista.

## Evaluar un agente

`node scripts/cases.mjs preguntas.jsonl` prepara seis preguntas con sus datos. Entrega cada línea al agente por separado. `node scripts/score.mjs respuestas.jsonl` comprueba la versión, el recibo, la conclusión y el cambio con pesos fijos. Hay [ejemplos](examples/README.md) de respuestas correctas e incorrectas.

Knolo verifica la consulta y los archivos utilizados. Rate Lab calcula las tasas por separado. [Dos respuestas distintas](claims) pueden citar el mismo recibo válido.

## Autoría y licencia

Los datos sintéticos, la metodología, los ejemplos y el código se publican con licencia [Apache-2.0](LICENSE). [NOTICE](NOTICE) incluye los créditos de Knolo. OpenAI Codex ayudó a diseñar, programar, documentar y probar el proyecto y a elaborar los datos ficticios. [Concurso de Knolo #294, categoría 3](https://github.com/HiveForensics-AI/knolo-core/issues/294).
