# Rumi — Historial de cambios

Resumen de lo que se ha hecho en la app, del más reciente al más antiguo, para tener el contexto a mano.
El detalle de cada cambio está en `git log`.

## Reglas generales

- **Sin coautores de IA en git:** ningún commit ni PR lleva `Co-Authored-By` de Claude ni de otra IA, ni líneas como "Generated with…".
  El autor es siempre la persona del repo.
- **Comentarios de código en inglés:** todos los comentarios del código van en inglés.
  Los textos que ve el usuario van en `src/i18n/translations.ts` (es/en).

## 2026-12-22

- **Versión 1.22.1, nieve que se mueve:** en temporada navideña los copos del header petróleo caen despacio y se mecen (`HeaderSnow`); al tocar o deslizar el dedo sobre el header se apartan y vuelven a su caída (`useSnowTouch`, solo escucha el toque, botones y scroll siguen igual). Con Reducir movimiento quedan quietos.
- **Versión 1.22.0, registrar desde notificaciones del banco (Pro, Android):** con el permiso de acceso a notificaciones, un servicio nativo (`modules/rumi-bank-notifications`, `RumiNotificationListener`) guarda en el teléfono las notificaciones que parecen un pago o un ingreso (monto + palabra de movimiento; se ignoran WhatsApp, Telegram y redes). Al abrir Rumi, `src/utils/bankCapture.ts` las lee (monto en formato colombiano o gringo, comercio, banco, tarjeta de crédito; descarta códigos, rechazos, ofertas y saldos), junta las repetidas (push y SMS del mismo pago) y las muestra en Inicio en "De tus notificaciones": Registrar (gasto con la categoría que sugiere Rumi y la cuenta del banco por nombre), Revisar (abre Agregar lleno, `captured`) o descartar. Si el movimiento ya se anotó a mano (mismo monto y tipo en ±36 h), sale de la lista. Se activa en Ajustes con una explicación antes de pedir el permiso; es Pro (`bankCapture`). Política de privacidad actualizada.

## 2026-12-10

- **Versión 1.21.1, cuentas saldadas recientes:** en Actividad, la sección "Cuentas saldadas" solo muestra las que se saldaron en los últimos dos meses (`recentlyClosedDebts`, `SETTLED_VISIBLE_MONTHS`). Las más viejas dejan de listarse, pero sus movimientos siguen en el historial.

## 2026-12-07

- **Versión 1.21.0, arrastrar entre pestañas:** como la barra de Apple, además de tocar una pestaña se puede deslizar el dedo por la barra. La píldora de la pestaña activa sigue al dedo como una gota (se agranda y se vuelve un lente blanco), la pestaña bajo el dedo se resalta con un toquecito háptico al cruzarla, y al soltar se abre. Un toque normal sigue funcionando igual. Hecho en `RumiTabBar` con `PanResponder` + Reanimated: un deslizamiento lateral de más de 8 px le quita el gesto al botón de la pestaña. Funciona igual en iOS y Android.
- **Versión 1.20.0, barra de pestañas flotante:** la barra de abajo deja de estar pegada al borde y pasa a ser una píldora flotante con esquinas redondeadas, margen a los lados y sombra suave. El contenido pasa por detrás: en iOS 26+ con el vidrio nativo de Apple (`GlassView` de `expo-glass-effect`, tinte crema), en iOS anterior con `BlurView`, y en Android con un fondo blanco al 94% sin desenfoque (el blur de Android es lento). `BrandScreen` deja espacio al final de cada pestaña para que nada quede tapado, y el + de Inicio se sube sobre la barra (`tabBarHeight`). El recorrido `dictate` toca el + por su `testID` en vez de coordenadas.

## 2026-12-02

- **Versión 1.19.6, gasto a una tarjeta de crédito:** dictar "gasto de 50 mil a la tarjeta de crédito Rappi" abría los pasos de Deuda (como si fuera un pago a la tarjeta) y pedía de dónde salía la plata. Ahora, con una palabra de gasto ("gasté", "gasto", "compré", "cargué"), "a la tarjeta" / "al crédito" significa cargarlo a la tarjeta: queda como gasto con esa tarjeta como origen. Las tarjetas se reconocen por su nombre ("con la tarjeta Rappi", "con Rappi"), y "la tarjeta de crédito" sin cuenta de crédito apunta a la tarjeta registrada, no al banco. "Pagué la tarjeta Rappi" o "aboné a la tarjeta" siguen siendo pagos de deuda.
- **Versión 1.19.5, gorro y nieve en relieve:** inspirado en el ícono navideño de Mercado Libre, el gorro de Santa del ícono pasa de plano a "felpa": luz de arriba a la izquierda, pliegues suaves en la tela, borde y pompón hechos de mechones con pelitos, y una sombra de contacto sobre los billetes. Se ve con volumen sin ser 3D. Las bolitas del acebo tienen la misma luz. La nieve de la app (encabezados de las tabs y la animación de entrada) usa `SnowFlake`: cada copo es una bolita iluminada con sombra en vez de un punto plano, y en los encabezados se nota más. El monocromo de Android no cambia.

## 2026-12-01

- **Versión 1.19.4, dictado más paciente:** en Android el reconocedor de Google cortaba la toma en la primera pausa corta ("gasté… cincuenta mil" se quedaba en "gasté") y volvía a arrancar. En Android 13+ la toma ahora es continua (sin pitido): Rumi la termina 1,8 s después de oír un gasto completo (monto y descripción), 2,6 s después de la última palabra si aún no lo es, a los 7 s si nadie habla, o a los 14 s. En Android 12 o menos los silencios de corte suben a 2–2,5 s. En iPhone y Android, si el reconocedor se rinde porque la persona aún no hablaba (pero el micrófono sí oía), Rumi vuelve a escuchar en silencio, hasta 2 veces dentro de 7 s, en vez de saltar a otra forma de escuchar y marcar la primera como rota.

## 2026-11-30

- **Versión 1.19.3, restaurar en un teléfono nuevo:** la pantalla Pro dice, encima de "Restaurar compra", que en un teléfono nuevo hay que entrar con la misma cuenta de App Store o Google Play con la que se pagó y tocar Restaurar compra; Pro vuelve sin pagar de nuevo (`pro.restoreHint`). Si cambia de tienda (iPhone a Android o al revés) no se restaura solo: se da un Pro promocional en RevenueCat con su ID de soporte.

## 2026-11-25

- **Versión 1.19.2, dictado en tablets:** en una Redmi Pad Pro 2 (HyperOS) el dictado se abría y se cerraba sin entender nada. El reconocedor predeterminado de algunas tablets responde "no-speech" apenas arranca; ahora, si eso pasa en los primeros 2,5 s sin nivel de micrófono, Rumi prueba la siguiente forma de escuchar, y en Android la última pide por nombre el reconocedor de Google (`com.google.android.googlequicksearchbox`).
- **Versión 1.19.1, nieve al abrir:** del 1 de diciembre al 6 de enero de cada año cae nieve sobre la animación de entrada (la carita de Rumi) además de los copos en los encabezados (`FallingSnow` en `BootSplash`).
- **Versión 1.19.0, Rumi de Navidad:** el ícono (iOS claro, oscuro y tintado; Android adaptativo y monocromo; splash y notificaciones) lleva un gorro de Santa grande sobre la esquina de los dos billetes, acebo en la esquina inferior del billete coral y nieve en el fondo. Se genera con `RUMI_ICON_XMAS=1 swift scripts/generate-papel-icon.swift`; **en enero** se corre sin la variable y se saca otro release para volver al ícono normal. Dentro de la app, los encabezados petróleo de cada tab muestran copos suaves del 1 de diciembre al 6 de enero (`isChristmasSeason` en `src/utils/season.ts`, `HeaderSnow`); se apagan solos sin release.

## 2026-11-21

- **Versión 1.18.3, Rumi entiende las cosas por su nombre de todos los días:** "¿en qué fecha compré la comida de mi mascota?" respondía con todo lo de Comida, porque "comida" coincidía con el nombre de una categoría y "mascota" solo a medias. Ahora las preguntas pasan por las mismas palabras que archivan las notas (`SPEND_KINDS`): "gasolina", "tanqueé", "el perro", "veterinario", "mercado" o "mantenimiento de la moto" llegan a la categoría de la persona para eso aunque se llame distinto. Lo que va después de "de/del/para/for my" es para quién o para qué fue y decide ("la comida de mi mascota" es Mascotas; "el concentrado del perro", su subcategoría). Sin categoría de mascotas, "comida" ya no responde con toda la comida: busca en las notas. Singular y plural cuentan igual ("mascota" = "Mascotas"). Cuando pasó varias veces, la respuesta da cada fecha con qué fue y cuánto (hasta 5). Pruebas en `src/utils/ask/__tests__/spendKinds.test.ts`.

## 2026-11-20

- **Versión 1.18.2, dictado con TV o radio de fondo:** la supresión de ruido del teléfono quita el ruido parejo pero no otras voces, así que el dictado escribía lo que decía un televisor. Ahora Rumi mide qué tan fuerte llega cada palabra: la voz de quien habla al teléfono llega más fuerte que una del otro lado del cuarto, y las palabras suaves al principio y al final de la toma se descartan (`nearSpan` / `nearAlternatives` en `src/utils/dictation.ts`). Además la toma termina sola 1,3 s después de que se oyó de cerca un monto con descripción, y nunca dura más de 8 s, porque con un televisor prendido el reconocedor nunca detecta silencio.
- **Versión 1.18.1, videos sin pantalla negra:** en iPhone, "Ver los videos en YouTube" dejaba la pantalla en negro (la app de YouTube no abría bien la playlist). Ahora la guía se cierra y la playlist se abre dentro de Rumi en el navegador del sistema (`expo-web-browser`).
- **Versión 1.18.0, videos en la guía:** la guía "?" tiene un botón "Ver los videos en YouTube" que abre la playlist "Cómo usar Rumi" del canal @rumifinanzas. Los títulos de los Shorts del canal pasan a frases que la gente busca ("Cómo controlar tus gastos…", "Gastos hormiga…", "Presupuesto por quincena…").

## 2026-11-19

- **Versión 1.17.3, mosaico claro:** la tarjeta oscura de la 1.17.2 cortaba con el fondo crema de la app. Ahora "¿A dónde se va tu plata?" es una tarjeta blanca como las demás: bloques en un tono suave del color de cada categoría con texto oscuro, borde del color al elegirlos, y **todos** llevan su ícono en un círculo de su color (los pequeños, solo el ícono; su nombre y % están en la leyenda). La etiqueta del cambio frente al mes pasado usa los colores claros de alerta y de éxito. Video de la App Store regrabado con este diseño y con las mismas cifras en todas las escenas.

- **Versión 1.17.2, mosaico más cuidado:** al volver a Análisis desde otra pestaña, el bloque elegido seguía marcado y los demás quedaban atenuados al 45%, tanto que sus porcentajes no se leían. Ahora la elección se borra al salir de la pestaña y nada se atenúa: el bloque elegido lleva un borde. Rediseño: tarjeta oscura con el total del mes grande, una etiqueta con cuántos puntos subió o bajó la mayor categoría, bloques con degradado, ícono en círculo, porcentaje, nombre y monto cuando caben, y una leyenda debajo con todas las categorías (tocarla también abre el detalle), para que los bloques pequeños siempre se lean. El video de la App Store usa este diseño.

- **Versión 1.17.1, ranking compacto:** en Análisis, el "Ranking de categorías" pasa de tarjetas grandes a una tabla: una línea por subcategoría con su ícono, porcentaje y monto, y una nota corta debajo solo si pasó o va cerca del tope, va bien con su tope o es el gasto más frecuente. Ocupa cerca de un tercio de antes, porque el mosaico de arriba ya dibuja las partes.
- **Tiendas para EE. UU.:** ficha es-US de Play en español con capturas en dólares, fichas en-GB, en-CA y en-AU, y el video de vista previa en inglés (`marketing/store/preview-en.mp4`).

- **Versión 1.17.0, "¿A dónde se va tu plata?":** en Análisis, encima del ranking, el gasto del mes como un mosaico: un bloque por categoría, del tamaño de su parte, con su ícono, su color y 🐜 si tiene gastos hormiga. Arriba, una frase con la categoría que más se lleva y cuántos puntos subió o bajó frente a los mismos días del mes pasado. Tocar un bloque abre sus subcategorías y su cambio; las categorías de menos del 4% (o pasada la séptima) se juntan en "Otras". Sin librerías nuevas: el mosaico se arma con vistas (`src/utils/mosaic.ts`, `src/components/SpendMosaic.tsx`). Recorrido `e2e/spend-mosaic.yaml`.

- **Versión 1.16.3, ningún movimiento sin categoría elegida:** un ingreso guardado sin tocar la categoría quedaba como Café, porque el flujo guiado arrancaba con `cafe` y el formulario completo y la edición elegían "Salario" o la primera subcategoría al cambiar de tipo. Ahora nada viene marcado: la categoría la elige la persona (o sale de lo que dictó o escribió en la descripción), y sin ella Ingreso no pasa del paso de categoría y ni el formulario completo ni la edición guardan ("Elige una categoría para guardarlo…"). Recorrido `e2e/income-needs-category.yaml`.

## 2026-11-18

- **Versión 1.16.2, Rumi en dólares sin ejemplos de Colombia:**
  - **Sin Nequi ni Bancolombia en dólares:** quien usa USD ve PayPal y Venmo en la ayuda de "Disponible", en "¿Con qué pagaste?", en la guía y en el ejemplo de dictado ("20 dólares en almuerzo"). Los bancos sugeridos son Chase y Bank of America (`bankPresets`, como `walletPresets`). Las claves `…Usd` pasan por `currencyCopyKey`.
  - **El registro rápido y el de un toque cierran apenas se guarda el gasto:** la plantilla, lo aprendido de la descripción y la notificación ya no pueden dejar la pantalla abierta si fallan o tardan.
  - Recorrido `e2e/usd-quick-add.yaml`; `fresh-start` acepta `CURRENCY=USD`.

- **Versión 1.16.1, "¿en qué mes…?":** "¿en qué mes compré la comida del gato?" respondía la comida de este mes; ahora busca en todo el historial y dice la fecha, como "¿cuándo…?". "Mes", "semana" o "año" después de "qué/cuál" ya no fijan el periodo, y "which month did I buy…?" responde la fecha en vez de sí/no.

- **Versión 1.16.0, Pregúntale a Rumi como asesor** (plan en `docs/ASK_ENGINE.md`, pasos E y C):
  - **Cada respuesta dice qué tan segura es:** debajo del texto, "Estimación", "Deducido de tus datos" o "Por confirmar" con lo que supone ("Ritmo del día a día de este mes y de 3 meses anteriores", "Comparado con el mismo número de días de septiembre"). Las sumas de movimientos salen sin etiqueta (`basis`/`assumptions` en `AskResult`).
  - **Preguntas nuevas** (`src/utils/ask/advisor.ts`): "¿por qué tengo menos dinero?" (qué subió y si entró menos, frente a los mismos días del mes pasado), "¿en qué estoy gastando demasiado?" (topes pasados o que van más rápido que el mes, y categorías muy por encima de lo habitual a esta altura), "¿qué suscripciones / gastos fijos tengo?" (pagos que se repiten, Netflix incluido), y "¿cómo voy con mi presupuesto?" ahora dice el ritmo ("90% usado con el 65% del mes").
  - **Pro:** "¿qué me falta pagar este mes?" (pagos que se repiten y no han salido, con fecha) y "¿cuánto debería ahorrar?" (20% del ingreso frente a lo que te suele sobrar). Nueva línea en la pantalla de Pro.
  - Recorrido `e2e/ask-rumi.yaml`.

- **Versión 1.15.0, Pregúntale a Rumi más preciso y coherente** (auditoría y plan en `docs/ASK_ENGINE.md`):
  - **Una sola cuenta del mes:** "¿cuánto puedo gastar hoy?", "¿puedo comprar algo de 500 mil?", "¿cuánto me queda?" y "¿cómo cierro el mes?" usan las mismas cifras (`src/utils/ask/snapshot.ts`): lo que el ingreso aún cubre después de las cuentas pendientes, y dónde cae el mes al ritmo habitual. El límite diario dice también el ritmo y con cuánto cerrarías.
  - **El efectivo cuenta:** si en las cuentas hay menos de lo que el ingreso cubre, el límite diario usa lo disponible y dice ambas cifras. "¿Cuánto me queda?" resta las cuentas que faltan este mes.
  - **Sin respuestas falsas:** "¿por qué…?" o "a final de mes" ya no buscan "qué" o "final" en las notas ni dicen "$0 en 0 movimientos". Una palabra después de "por/para/a" que ninguna nota tiene ya no se responde como búsqueda.
  - **Periodos nuevos:** "esta quincena" / "la quincena pasada" (1–15 y 16–fin) y "los próximos 30 días" (estimación con las cuentas fijas que vencen en ese lapso y el gasto del día a día a tu ritmo). "¿Cómo estarán mis finanzas a final de mes?" va a la proyección.

## 2026-11-17

- **Versión 1.14.1, sin tarjetas duplicadas:** la 1.13.2 había reabierto las tarjetas que versiones anteriores cerraron al pagarlas, y quien ya había creado otra igual en Patrimonio quedó con dos (por ejemplo, dos Rappi en "¿De dónde sale?" y en Mover). Lo que manda es lo definido en Patrimonio: al abrir, una tarjeta en 0 cuyo último movimiento es un pago total anterior a la 1.13.2 vuelve a cerrarse (`CUPO_KEPT_OPEN_SINCE` en `closePaidInstallments`). Las que se pagan desde la 1.13.2, o que se usaron después, siguen abiertas.
- **Versión 1.14.0, pedir la reseña en buen momento:** justo después de guardar un movimiento, con racha de 7 días o más y al menos 15 movimientos, Rumi abre la ventana nativa de calificar de la App Store o Google Play (`expo-store-review`, `useReviewPrompt` en Inicio, regla en `src/utils/reviewPrompt.ts`). Como máximo 3 veces y con 120 días entre una y otra (`settings.reviewAsk`); el sistema puede no mostrarla. Sin pantalla propia de "¿te gusta Rumi?", porque las tiendas no permiten filtrar a quién se le pide.
- **Versión 1.13.2, tarjetas y cupos no se cierran al pagarlos:** pagar el total de una tarjeta, credicheque, cupo o crédito rotativo ya no la saca de Patrimonio; queda en 0 usado con el cupo libre para volver a comprar o hacer avances (`closedAtAfterBalance` solo cierra cuotas fijas sin cupo). Al abrir la app, las tarjetas que una versión anterior cerró vuelven a Patrimonio (`closePaidInstallments`). Los créditos de cuota fija siguen saliendo de Patrimonio al saldarlos.
- **Versión 1.13.1, solo cuentas que alcanzan:** con el monto ya escrito, "¿De dónde sale?" ofrece solo las cuentas que tienen el valor completo (pagar una deuda o tarjeta, gasto en efectivo/débito, Mover). Pagar $100.000 ya no ofrece Nequi con $40.000. Las tarjetas de crédito siguen apareciendo en un gasto. Si ninguna alcanza, el aviso dice "Ninguna cuenta tiene $X" y cuál es la que más tiene (`liquidPocketsForPay`/`pocketMoveSources` con `need`, `NoMoneyHint need`). Editar un movimiento no filtra (sigue el aviso al guardar).
  - **Rumi aprende de dónde pagas:** la cuenta que se ofrece primero es la que más usas para esa subcategoría (gasto), esa deuda (pago) o ese origen (Mover, también el destino); si esa no alcanza, la siguiente habitual o la que más tiene (`src/utils/habits.ts`: `usualSourceAccounts`, `usualDestinationAccounts`, `pickUsual`). Los chips de subcategoría del gasto rápido van por uso (más usadas primero; empate, la más reciente) en vez de solo la última.
  - **Pregúntale a Rumi:** "¿cuántos días llevo de racha?" (días, comodines, si hoy ya cuenta) y "¿de qué cuenta puedo pagar 100 mil?" / "¿con qué cuenta pago la visa?" (solo las cuentas que alcanzan, la habitual primero; sin monto usa el saldo de la deuda nombrada). Handlers `streak` y `payFrom`, antes de `percent`.

- **Versión 1.13.0, la racha pasa al encabezado y se cuenta sola:**
  - **Chip "🐜 5" en el encabezado de Inicio**, junto a ayuda, ojo y perfil. Ya no hay tarjeta de racha en Inicio ni dentro del Diario de 14 días (`StreakCard` se borró; `StreakChip`). Un punto coral mientras hoy no hay nada anotado; dorado en los días de hito (7, 15, 30…). Al tocarlo abre la hoja con los 7 días, los comodines, "Compartir mi racha" y la hora del recordatorio.
  - **Sin "Hoy no gasté":** la racha solo cuenta días con un movimiento anotado. Un día sin nada lo cubre un comodín si hay. Los días marcados en 1.11.0 siguen contando (`noSpendDays` se lee, ya no se escribe).
  - **Correo de soporte de Rumi** dentro de la app (`SUPPORT_EMAIL`, "Reportar un error", pantalla de privacidad, `app.json`): soporte.rumifinanzas@gmail.com.

- **Versión 1.12.0, tarjeta de racha para historias:**
  - **"Compartir mi racha"** en la tarjeta de racha (también dentro del Diario de 14 días) desde el primer día. En los días 7, 15, 30, 60, 100, 200 y 365 el botón se vuelve coral con "¡7 días! Compártelo en tus historias 🎉" (`STREAK_MILESTONES`, `streakMilestone` en `src/utils/streak.ts`).
  - **La imagen:** 9:16, 1080×1920, fondo crema con el billete coral, el número de días, los últimos 7 días, un sello en los hitos, el QR de descarga (`assets/images/qr-descargar.png`, abre `docs/descargar.html`), "Anota tus gastos conmigo 🐜" y "Cuentas claras, mente tranquila." Nunca muestra montos. Se ve antes de compartir y se envía con el menú del teléfono (Instagram, Facebook, WhatsApp). `StreakShareSheet`, con `react-native-view-shot` (módulo nativo nuevo: `pod install` en `ios/`).
  - Desde esta versión Android se compila en la Mac (`eas build --local`) y se sube a Play por la API; iPhone va por TestFlight.

- **Versión 1.11.0, racha y recordatorio diario para anotar** (primer paso de la estrategia de hábito; ver `marketing/ESTRATEGIA.md`):
  - **Racha 🐜:** días seguidos con al menos un movimiento anotado (cuenta el día en que se anotó, `createdAt`) o marcado con **"Hoy no gasté"**, para que un día sin gastos no rompa la racha. Hoy nunca la rompe: queda pendiente hasta que termina el día. Se calcula desde el historial, sin guardar un contador (`src/utils/streak.ts`).
  - **Comodines 🧊:** cada 7 días seguidos se gana uno (máximo 2); un día que se pasa sin anotar gasta uno solo y la racha sigue.
  - **Recordatorio diario para anotar:** encendido por defecto a las 20:00 (`logReminder` en ajustes; se cambia la hora o se apaga desde la tarjeta). Se planean los próximos 7 días como los demás recordatorios (`ReminderScheduler`, ids `log-AAAA-MM-DD`); si ya hay registro hoy, el de hoy no sale. Cuatro textos con la voz de Rumi, y el próximo dice la racha ("Llevas 5 días seguidos…"). Al tocarlo abre Agregar. `src/utils/logReminder.ts`, `LogReminderSheet`.
  - **Dónde se ve:** en Inicio, dentro del Diario de 14 días mientras corre (reemplaza el botón "Activar aviso a las 8pm", que creaba un recordatorio de categoría), y como tarjeta propia "Tu racha" cuando el diario termina o se cierra. Muestra los últimos 7 días, los comodines, "Hoy no gasté" y la hora del recordatorio.
  - Recorrido `e2e/streak.yaml`.

## 2026-11-13

- **Versión 1.10.1, la primera para la App Store:**
  - **Solo iPhone:** `supportsTablet` apagado en `app.json` y `TARGETED_DEVICE_FAMILY = 1` en el proyecto de iOS, que está en git y por eso EAS no lo regenera desde `app.json`. No hay iPad para probarla y así no se piden capturas de iPad; en iPad corre en modo iPhone.
  - **Versión del proyecto de iOS al día:** decía 1.0 en `Info.plist` y `MARKETING_VERSION`; ahora 1.10.1, igual que `app.json`.
  - **`NSPhotoLibraryUsageDescription`:** Apple rechazó la build 2 (ITMS-90683) porque `expo-file-system` (código heredado) menciona la fototeca. Rumi nunca la pide; el texto lo dice así.
  - Ficha, privacidad y notas para Apple en `docs/APP_STORE_LISTING.md`.

## 2026-11-11

- **Versión 1.10.0, a partir de la encuesta a testers** (8 respuestas, NPS +75):
  - **Metas de ahorro en Patrimonio:** nombre, monto, fecha opcional (3, 6, 12 o 24 meses) y bolsillo (uno nuevo con el nombre de la meta o uno existente). Lo ahorrado es el saldo de ese bolsillo, así que la meta siempre cuadra con la plata real; "Aportar" abre Mover con el bolsillo como destino y el origen con más saldo. Con fecha, dice "Aparta $X al mes para llegar en <mes>" (redondeado al mil en COP) y avisa si la fecha ya pasó. Plan gratis: 1 meta; Pro: ilimitadas (`ProFeature` `goals`, `FREE_GOALS`). Se guardan en los ajustes (`savingsGoals`), así que entran en respaldos y copias. Lógica en `src/utils/savingsGoals.ts`.
  - **"Fechas" en Actividad:** una cuarta opción junto a Hoy / Esta semana / Este mes. Abre un calendario (toca el primer día y luego el último; no deja elegir días futuros) con atajos de 7 días, 30 días y este año; la primera vez arranca en los últimos 30 días. El resumen muestra ingresos, gastos, balance y gasto por categoría de esas fechas. `src/utils/dateRange.ts`, `DateRangeSheet`.
  - **El tip "Ajustes y tu seguridad" llega a quien ya tenía Rumi:** se muestra una vez, solo ese paso, a instalaciones de antes de la 1.9.0 que no tienen el bloqueo activado (un tester pidió "poner contraseña" sin saber que existe). Botón "Entendido". Bandera `securityTipDone` en los ajustes; restaurar un respaldo viejo no la borra.

## 2026-11-10

- **Versión 1.9.0. Pro de fundador por 90 días:** quien ya usaba Rumi cuando se prendió Pro ya no lo tiene gratis para siempre, sino por 90 días (`FOUNDER_DAYS` en `src/utils/pro.ts`). Los fundadores de antes empiezan a contar desde que abren la 1.9.0. La pantalla Pro dice hasta qué fecha lo tienen y, cuando termina, "Tu Pro de fundador terminó" encima de los planes; vuelven los límites gratis y nada de lo configurado se quita. Al pie de la pantalla Pro sale el "ID de soporte" (el id de RevenueCat, se copia manteniendo presionado) para encontrar un teléfono en RevenueCat y darle Pro de por vida, como al del dueño. La idea: que los testers de la prueba cerrada usen Pro, se acostumbren y luego se suscriban.
- **Versión 1.9.0. Tip "Ajustes y tu seguridad":** los tips del primer día tienen un tercer paso que señala tu inicial (arriba a la derecha) y explica que los datos se guardan cifrados solo en el teléfono, sin cuenta ni nube; que en Ajustes están el bloqueo con huella y las copias; y que sin un respaldo guardado afuera no se recuperan si se borra la app o se pierde el teléfono. Dura 10 s (los otros 4,2 s) y "Saltar" baja para no tapar la inicial. `e2e/subflows/fresh-start.yaml` espera hasta 25 s a que se cierren los tips.
- **Encuesta para testers:** `marketing/encuesta/crear-encuesta.gs` crea en Google Forms la encuesta (si les gustó, qué tan fácil fue, qué mejorarían, qué le falta, recomendación 0–10 y si pagarían Pro y cuánto), con las respuestas en una hoja de Google Sheets.
- **Versión 1.8.2. El aviso de versión nueva ya no espera a que cierres Rumi:** antes le preguntaba a Play al abrir y, al volver a la app, como mucho cada 30 minutos; y "Ahora no" callaba esa versión hasta cerrar la app, cosa que casi nunca pasa. Ahora pregunta cada vez que Rumi vuelve al frente (no dos veces en el mismo minuto) y "Ahora no" dura 2 horas; una versión más nueva vuelve a avisar enseguida. Reglas en `src/utils/storeUpdate.ts`. Sigue dependiendo de cuándo Play se entera de la versión nueva en el teléfono.
- **Versión 1.8.1. Agregar más simple:** se quitó el enlace "Plantillas y modo guiado ›" del formulario de gasto, la pantalla "¿Qué pasó?" con sus tarjetas y plantillas, y el selector "Modo guiado / Formulario avanzado". Registrar un gasto ya es una sola pantalla y el buscador de categorías crea la subcategoría al escribir, así que eran caminos repetidos. Los pasos de Ingreso, Mover y Deuda siguen (las pestañas, el dictado, "Pagar cuota" y "Agrega un ingreso" los usan); "Atrás" desde el primer paso vuelve al formulario de gasto, y el contador de pasos ya no cuenta la pantalla quitada. El formulario avanzado queda solo para los recordatorios y "Abrir completo" de los registros de un toque. `FRIENDLY_TEMPLATES` se conserva porque traduce los nombres de subcategorías que esas plantillas crearon.
- **Versión 1.8.0. Excel por año y exportaciones en Pro:** en Ajustes → Tus datos, "Exportar a Excel (por año)" arma un `.xlsx` con una hoja "Resumen" (los 12 meses con ingresos, salidas, balance y cantidad de movimientos, más el total del año) y una hoja por mes con sus movimientos y totales. Usa meses calendario, como los lee un contador. Si hay movimientos de varios años, primero pregunta "¿De qué año?". Exportar a Excel, exportar movimientos (CSV) y exportar respaldo (JSON) son de Rumi Pro; restaurar un respaldo y las copias automáticas siguen gratis, y los fundadores conservan todo. Librería: SheetJS 0.20.3 (desde cdn.sheetjs.com, sin módulo nativo). Las filas de cada movimiento salen de `src/utils/movementRows.ts`, compartido por CSV y Excel.
- **"Buscar actualización" en Ajustes → Ayuda (Android, instalada desde Play):** le pregunta a Google Play en ese momento, sin esperar los 30 minutos del aviso automático. Si hay versión nueva, abre la actualización de Play en pantalla completa; si no, dice qué versión tienes. Recorrido nuevo `e2e/export-excel.yaml`.

## 2026-11-09

- **Versión 1.7.0. Tu mes desde el día de pago, la fecha de cualquier movimiento, plan para salir de deudas y "¿me alcanza?" a futuro:**
  - **"Mi mes empieza el día" en Ajustes** (1 a 28, por defecto 1). Con 24, noviembre va del 24 de octubre al 23 de noviembre (un mes que empieza el 16 o después lleva el nombre del mes donde cae la mayoría de sus días). Lo siguen Inicio, topes, Plan, la proyección de fin de mes, Actividad (muestra el rango debajo del nombre del mes) y Pregúntale a Rumi. Los recordatorios de pagos siguen con el mes calendario. Código: `setMonthStartDay` / `budgetMonthOf` en `financeMath.ts`.
  - **Chip de fecha al registrar y al editar:** "Hoy ▾" abre una fila de días (Hoy, Ayer y hasta dos meses atrás). Reemplaza el chip que solo salía al dictar. Al editar, cambiar el día conserva la hora.
  - **Plan para salir de deudas (Pro)** en Patrimonio: todos ven cuándo salen de deudas pagando solo las cuotas. Con Pro se elige un abono extra al mes; Rumi lo pone en una deuda, pasa la cuota de cada deuda pagada a la siguiente y dice cuántos meses antes terminas, cuánto ahorras en intereses y en qué orden pagar (la más cara primero si hay tasas, si no la más pequeña). `src/utils/debtPlan.ts`.
  - **Tasa de interés opcional en tarjetas y créditos:** mensual (1,9) o efectiva anual (25% EA, se convierte a mensual). Se guarda en `interestRate` como % mensual; editar ya no la deja en 0.
  - **"¿Me alcanza para … en diciembre?" (Pro):** con un mes futuro o "en 3 meses", Rumi dice cuánto separar al mes y por quincena, y si alcanza con lo que te suele sobrar (ingresos menos salidas de los últimos 3 meses); si no, cuánto falta y en qué mes lo juntas. En el plan gratis sale un aviso con "Ver Rumi Pro". El "¿me alcanza?" del mes actual sigue gratis.
  - Recorrido nuevo `e2e/date-and-month.yaml`.
- **Versión 1.6.1. "Tarjetas y créditos" en el selector de cuentas:** al elegir el origen en "Mover", el rotativo, el credicheque y el cupo estaban dentro del grupo "Tarjetas de crédito", y no se encontraban. El grupo ahora se llama "Tarjetas y créditos" ("Cards & credit").
- **Versión 1.6.0. Actualizar sin entrar a Play Store:** en Android, al abrir Rumi (y al volver a ella, como mucho cada 30 minutos) la app le pregunta a Google Play si hay una versión nueva, también en la prueba interna. Si la hay, sale "Hay una versión nueva de Rumi" con "Actualizar" y "Ahora no". Con "Actualizar", Play la instala en pantalla completa y Rumi se vuelve a abrir, sin tocar los datos. "Ahora no" vale hasta que se vuelva a abrir la app. Lo hace un módulo nativo propio (`modules/rumi-store-update`, Play In-App Updates `app-update` 2.1.0), solo en Android. En iPhone no hace nada. Funciona desde la primera versión que lo trae: la 1.6.0 hay que instalarla una vez desde Play.
- **Builds a la prueba interna sin subir el AAB a mano:** `eas submit` usa la llave de la cuenta de servicio `eas-submit@rumi-play.iam.gserviceaccount.com`, guardada en `credentials/` (fuera de git). La 1.5.1 (15) fue la primera que subió así.

## 2026-11-08

- **Versión 1.5.1. Crédito rotativo en Créditos y cuotas y destinos según el producto:** al agregar o editar un crédito se puede marcar "¿Puedes pasar plata de este crédito a tu cuenta? Sí, es rotativo" con su cupo total; aparece como origen en "Mover", muestra "Cupo disponible" en Patrimonio y no se cierra al pagarlo hasta $0 (sigue teniendo cupo). Destinos: el avance de una tarjeta de crédito va a Efectivo o al Banco principal; un rotativo, credicheque o cupo solo al Banco principal. El recorrido `e2e/credit-draw.yaml` ahora prueba el rotativo en Créditos y cuotas.
- **Versión 1.5.0. Avances y uso de cupo:** en "Mover", el origen puede ser una tarjeta de crédito, un credicheque o un cupo rotativo abierto (aparecen con su cupo disponible), y el destino depende del producto (ver 1.5.1). La plata entra al bolsillo y la deuda sube lo mismo: no cuenta como ingreso ni como gasto, y el patrimonio no cambia. Si la tarjeta tiene el cupo total registrado, no deja sacar más del cupo libre. En Actividad se ve como "Avance · Credicheque → Ahorros". Editar o borrar el movimiento devuelve la deuda y el bolsillo a como estaban. "Pregúntale a Rumi" responde "¿cuánto saqué en avances?" aparte de las transferencias entre bolsillos. La comisión del avance se anota aparte como gasto. Lo prueba el recorrido `e2e/credit-draw.yaml`.

## 2026-11-06

- **Versión 1.4.0. "Rumi no reconoce estas descripciones" en Análisis:** junta los gastos cuya descripción Rumi no sabe ubicar por sí solo (sin lección, sin subcategoría nombrada, sin costumbre, sin palabra conocida), agrupados por descripción con cuántas veces y el total. "Elegir categoría" mueve todos esos gastos y le enseña la descripción. "Dejar así" solo le enseña la categoría que ya tienen. Si no hay nada, no se muestra. Recoge sobre todo gastos viejos o editados, porque al elegir a mano en el registro Rumi ya aprende. Lo prueba el recorrido `e2e/teach-unknown.yaml`.
- **Rifas, chance, lotería y apuestas:** Rumi ya reconoce estos gastos por la descripción (rifa, chance, lotería, baloto, apuesta, BetPlay, Wplay, raspa y gana, casino, bingo; raffle, lottery, betting en inglés) y los lleva a Ocio · Rifas y apuestas. Si esa subcategoría no existe, la crea al guardar. "Boleto" solo no cuenta, porque también puede ser de bus o de cine.
- **Rumi se ve como "Rumi Pro" mientras Pro está activo:** en Inicio aparece una etiqueta dorada "PRO" junto a "Rumi", y al abrir la app sale "Rumi Pro" debajo del logo. Lo ven quienes pagan y los fundadores. Si la suscripción vence, vuelve a ser Rumi normal. El teléfono guarda el último estado (`showsPro` en `rumi.pro.v1`) para que el splash lo muestre antes de que responda la tienda. El recorrido `e2e/pro/limits.yaml` lo comprueba.

## 2026-11-05

- **Pestañas que no se quedan pegadas:** sin `freezeOnBlur`. En Android, a veces al cambiar de pestaña la barra se movía pero seguía viéndose la anterior (Plan en vez de Inicio o Actividad) hasta cerrar la app. Las otras mejoras de fluidez del 23 de octubre siguen.
- **Rumi Pro se prende (1.2.0):** la llave de RevenueCat para Android está en EAS (producción), así que el build 1.2.0 muestra los planes de Play (`rumi_pro`: mensual COP 10.000, anual con 7 días gratis). La política de privacidad (app y web, es/en) explica qué recibe RevenueCat (identificador anónimo, IP, modelo, versión y, si compras, la compra; nunca movimientos, nombre ni correo) y la de la app corrige el micrófono (el dictado existe desde octubre). Términos con el plan gratis y Pro, y la web con una sección de planes.
- **Rumi Pro listo en el código, apagado hasta tener la llave de RevenueCat:** suscripción mensual o anual por Google Play y App Store, validada con RevenueCat (`react-native-purchases` ~10.16; la 11 pide un pod que aún no está en CocoaPods). El plan gratis tiene 5 preguntas a Rumi al mes, 3 topes (el de la cuota de una deuda no cuenta) y 3 recordatorios (los avisos de deudas siguen gratis); al pasar el límite se abre la pantalla Pro, y nada de lo que ya existe se quita. Quien ya usaba Rumi antes de prender Pro lo tiene gratis para siempre ("fundador"). Ajustes muestra "Rumi Pro". Sin `EXPO_PUBLIC_REVENUECAT_*_KEY` la app funciona igual que antes: 496 pruebas y los 8 recorridos de Maestro pasan. Pasos para prenderlo en `docs/PRO.md`.
- **Sitio web completo en español e inglés:** la página de inicio muestra cada función con su captura (registrar, Plan, Actividad, Patrimonio), una conversación de ejemplo con Pregúntale a Rumi, por qué Rumi y preguntas frecuentes. Todo existe también en inglés bajo `/en/` (inicio, prueba, privacidad y términos), con capturas en USD. Cada página tiene el selector ES | EN y etiquetas `hreflang`; un navegador en inglés que entra por primera vez a la raíz va a `/en/`, y la elección hecha en el selector se recuerda. Nuevos términos de uso (`terms.html`), que las tiendas piden para vender suscripciones.

## 2026-11-02

- **Pregúntale a Rumi busca en las descripciones de todo el historial (1.1.0):** "¿cuánto gasté en una recarga a movistar?" o "recarga movistar" encuentran el gasto aunque sea de otro mes. Sin período en la pregunta, la búsqueda por descripción mira todo el historial ("todo tu historial"); con período ("en septiembre") se queda en ese período. Si son uno o dos movimientos, la respuesta dice el día. Nueva pregunta "cuándo": "¿qué día tomé didi?", "¿cuándo compré café?", "when did I take didi?" responden la fecha (con varias, cuántas veces, la última y el total). Primero busca una nota con todas las palabras, después la categoría nombrada y por último la nota con más palabras. Verbos y palabras de relleno ("tomé", "pedí", "fecha", "cuándo") ya no se buscan en la nota.
- **Más preguntas en lenguaje natural:** "¿cuántas veces pedí didi?" cuenta y "didi en promedio" promedia sobre la descripción. "¿ya pagué netflix?" / "¿pagué el arriendo este mes?" responden sí con la fecha o no con la última vez. "¿en qué gasté el 19 de octubre?" / "¿qué compré ayer?" listan los movimientos del día (hasta 5 y "N más"). "¿cuál fue mi gasto más grande?" y "¿cuál fue mi último gasto?" dan un movimiento con su fecha. Una descripción con todas las palabras gana sobre la categoría a la que llega una palabra clave ("netflix" no es todas las suscripciones, "almuerzo con Ana" no es toda la alimentación); nombrar la categoría ("café", "transporte") sigue dando la categoría. Plurales ("recargas", "didis") encuentran la nota en singular, "didi y uber" suma los dos, "por el didi" / "a mi mamá" saltan el artículo y "top-up" en inglés es una recarga.

## 2026-10-29

- **Exportaciones sin copias sueltas:** el JSON y el CSV que se comparten se escriben en `cache/rumi-exports`, que se vacía antes de cada exportación y al abrir la app (no justo al compartir, porque en Android la app que recibe puede seguir leyendo el archivo). También borra las exportaciones viejas que quedaron en la caché.
- **CI con permisos mínimos:** el token de GitHub Actions solo puede leer el repo, checkout no guarda credenciales y las acciones van fijadas por commit (v4.4.0).
- **Fecha de la política en la app:** la pantalla de privacidad dice "Última actualización: 27 de octubre de 2026" (antes 3 de octubre), igual que la web.

## 2026-10-27

- **Listo para dólares:** un ejercicio completo en inglés y USD (cuenta nueva, saldo y gastos con centavos, salario, crédito con su cuota, topes y preguntas a Rumi) cuadró al centavo, y se ajustó lo que sonaba a Colombia. El onboarding preselecciona la moneda según la región del teléfono (USD en EE. UU., Ecuador, Panamá, El Salvador, Puerto Rico…; pesos en el resto), y la persona la confirma igual. En USD, "+ Billetera" sugiere PayPal, Venmo y Cash App en vez de Nequi y Daviplata, la inversión sugerida es "CD" ("Depósito a plazo" en español) en vez de CDT, las tarjetas no mencionan credicheque y los ejemplos de Pregúntale a Rumi dicen "$200" en vez de "200k" / "200 mil". `currencyCopyKey` elige la versión en dólares de esos textos. La política de privacidad (web y en la app) dice "Reportar un error", como el botón.
- **Tiendas:** checklist de Play y App Store al día (prueba cerrada de 12 testers por 14 días, Data safety, cifrado), capturas en español e inglés/USD para las dos tiendas (`marketing/store/`), dos videos de la mascota (recordatorios e invitación a la prueba) y la página `docs/probar.html` a la que lleva su QR.

## 2026-10-26

- **Dictar cualquier movimiento:** el micrófono pasa a una barra "Díctaselo a Rumi" arriba en Agregar, encima de Gasto/Ingreso/Mover/Deuda. Un gasto llena el formulario rápido; lo demás abre su flujo guiado ya lleno y salta al primer paso que falte. Ingreso: "me pagaron la quincena" elige Salario (también Bonos, Reembolsos, Freelance). Mover: "pasé 200 mil de Nequi a ahorros" (de dónde y a dónde), "saqué 100 mil del cajero" (banco → efectivo), "ahorré", "invertí". Deuda: "aboné 300 mil a la tarjeta", "pagué la cuota del carro" (por el nombre de la deuda; si hay una sola, esa); "pagué con la tarjeta", "gasolina del carro" y "cuota de administración" siguen siendo gastos. La fecha dictada vale para todos los tipos y se ve en el resumen. Si escuchar falla al arrancar, Rumi prueba otra forma (en el teléfono → reconocedor del sistema → sin procesamiento de voz) y solo pide permisos cuando de verdad faltan.
- **Dictar un gasto:** en Agregar hay un micrófono junto al monto. Rumi escucha la frase ("gasté veinte mil en almuerzo con Nequi ayer"), muestra lo que oye y llena monto, descripción (que elige la categoría), cuenta y fecha; la persona revisa y guarda. "Ayer", "antier", "hace 3 días" o "el sábado" se vuelven la fecha real contada desde hoy, se ven en un chip (con ✕ para volver a hoy) y el gasto se guarda con esa fecha. Un ingreso dictado abre el flujo de ingreso con el monto. Contra el ruido: en iOS el micrófono usa el procesamiento de voz del sistema (quita ruido de fondo y eco), el reconocedor recibe el vocabulario de Rumi (cuentas, categorías, "mil", "lucas"), se piden varias versiones y gana la que tiene sentido como gasto, y en Android los límites de silencio cortan la toma al terminar de hablar. Reconoce en el teléfono cuando el idioma está instalado; si eso falla al instante, usa el reconocedor del sistema. `expo-speech-recognition` (módulo nativo): Android ya pide `RECORD_AUDIO`, iOS tiene los textos de permiso, y la política de privacidad explica el micrófono.
- **Intérprete de gastos dictados (primer paso del registro por voz):** `src/utils/dictation.ts` lee una frase como "gasté veinte mil en almuerzo con Nequi ayer" y saca tipo (gasto o ingreso), monto (cifras, "20 mil", palabras, "lucas", "palos", "un millón doscientos", "20 000", dólares con centavos), cuenta (nombre propio o "efectivo", "con la tarjeta", "débito"), fecha ("ayer", "antier", "hace 3 días", "el sábado") y la nota limpia para que `suggestCategory` elija la categoría. Todavía no hay micrófono ni pantalla; eso viene después.
- **Pulido para que nada se vea genérico:** Inicio sin etiquetas en mayúsculas (Disponible hoy, Este mes, Ingresos, Ver totales; el estilo `overline` ahora es frase normal en toda la app). Cero en pesos se muestra "$0" como las demás cifras, no "$0,00". Actividad dice "Octubre de 2026", no "Octubre De 2026". La guía no deja hueco en el primer ítem. En "Todos los gastos" las cifras van en tinta (no todo en rojo), sin la etiqueta "Gastos" repetida y con la flecha junto al monto. "Corregir movimiento" ya no repite el monto en pequeño. Los radios de hojas, avisos y selectores salen de la escala de `tokens.ts`, y la hoja de repetir gasto usa `sheetStyles`.

## 2026-10-25

- **Resto de modales con el mismo estilo:** "Corregir movimiento", "Todos los gastos/ingresos" y "Cómo usar Rumi" son hojas pegadas abajo con agarradera, títulos en frase normal (sin mayúsculas forzadas) y la opción elegida con borde en vez de relleno coral. El total del resumen es una cifra sobre la página, sin caja de color; la guía es una lista numerada con separadores en vez de tarjetas grises. Los avisos llevan el ícono pequeño junto al título en vez de un círculo encima. Estilos compartidos en `src/components/ui/sheet.ts`.
- **Hoja "Repetir gasto" con diseño propio:** pegada al borde de abajo (ya no flota ni tapa la barra de estado), con agarradera. Sale la etiqueta en mayúsculas "REPETIR GASTO"; "Gasto hormiga" pasa de píldora a texto ámbar junto a la categoría. El monto va grande, sin caja, sobre una línea como en un recibo, con "La última vez $X" debajo. Solo "Registrar" es coral: "Con plata / Con tarjeta" es un selector segmentado y el bolsillo ya conocido se ve como una línea. Las variantes `quiet` de `SpendSourcePicker` y `AccountChoiceChips` lo hacen posible sin tocar otras pantallas todavía.
- **"¿Gasté más que el mes pasado?" ya no responde por "Mascota":** el motor de preguntas leía "más" como el comienzo de una subcategoría (Mascota). Ahora las coincidencias parciales piden al menos 4 letras en la palabra de la pregunta.
- **Gastos en un toque dicen qué es:** cada botón muestra primero el concepto (Café, Netflix) y debajo, más pequeña, su categoría, con el color de la subcategoría; antes se cortaba en "Alimentaci…".
  Bajo una subcategoría "General", cada descripción es su propio botón (Almuerzo y Desayuno por separado).
- **Repetir un gasto es tocar, cambiar el valor y listo:** la hoja abre con el teclado en el monto y "Registrar $X" justo debajo, por encima del teclado; vacío registra el último monto (que se ve en gris) y lo escrito lo reemplaza. Sale el paso "Cambiar monto"; la cuenta y la observación opcional siguen abajo. Nuevo recorrido `one-tap`.
- **Análisis sin selector de periodo:** se quita Hoy / Esta semana / Este mes; la pantalla muestra el mes, y otros periodos se le preguntan a Rumi ("¿cuánto gasté esta semana?").

## 2026-10-23

- **Recorridos de prueba en el repo (`e2e/`, `npm run e2e`):** seis flujos de Maestro que se corren solos en el simulador antes de cada entrega. Detalle en `E2E.md`.
- **"Ver totales" muestra solo dónde hay dinero:** efectivo, billeteras, ahorros o bancos en 0 no aparecen, y las inversiones se ven debajo del total, aparte del disponible.
- **Mover dinero entre cualquier cuenta e inversión:** ahorros, bancos, efectivo, billeteras y cada inversión sirven de origen o destino; sale de una y entra a la otra.
  El resumen dice si el disponible baja o sube mientras el patrimonio no cambia.
- **El dinero solo sale de cuentas que lo tienen:** al mover, el origen lista solo cuentas con saldo (cualquiera puede recibir), y mover más de lo que hay se frena como un gasto.
  "+ Billetera" solo aparece donde entra dinero (una billetera nueva está en 0).
- **Navegación más fluida en Android:** las pestañas ocultas dejan de re-renderizar (`freezeOnBlur`), Actividad pinta antes de la revisión de categorías y esa revisión va ~6x más rápida (cachés en `suggestCategory`).
- **Respuestas de Rumi coherentes con Inicio:** comparar meses y "% del ingreso" cuentan cuotas de préstamos y no pagos de tarjeta ni traslados.
- **Pods de iOS sincronizados con el SDK 57:** el build de iOS volvía a fallar.
- **Una deuda pagada sale de Patrimonio aunque el pago se haya anotado como gasto:** un gasto en la subcategoría de una deuda (Créditos · Mamá) ahora cuenta como pago de esa deuda y baja su saldo; al llegar a 0 se cierra.
  Al abrir la app, los gastos ya guardados en esa subcategoría se convierten en pagos (del más antiguo al más reciente), así que las deudas ya pagadas se cierran solas.

## 2026-10-13

- **Dependencias al día con el SDK 57:** paquetes de Expo en los parches que pide `expo install --check` y React Native 0.86.3. Jest se queda en 30.
- **Vulnerabilidades:** `npm audit fix` quita la crítica (`shell-quote`) y otras; el audit de producción baja de 39 a 32, sin críticas.
  Las que quedan (`braces`, `node-forge`, `image-size`, `uuid`, `decode-uri-component`) vienen de Metro y del CLI de Expo y no tienen arreglo publicado.

## 2026-10-06

- **Idioma del teléfono desde el primer arranque (iPhone):** `CFBundleLocalizations` declara en/es. Antes, un iPhone en español abría en inglés.
- **Editar un gasto revisa el dinero:** el nuevo monto debe caber en la cuenta, contando el dinero que ese mismo movimiento devuelve a ella.
- **El motor aprende de tus correcciones:**
  - Elegir otra categoría a mano, cambiarla al editar o tocar "Dejar así" enseña esa descripción y su palabra clave (`taughtCategories`).
  - Lo aprendido gana sobre el diccionario y sigue a las subcategorías cuando se juntan. Se guardan hasta 300 enseñanzas.
- **Respaldo automático silencioso:**
  - Una copia cifrada al día en el teléfono; se guardan las últimas 7 (`autoBackup.ts`, `AutoBackupRunner`). No necesita iCloud ni Drive.
  - "Restaurar respaldo" ofrece las copias de los últimos días además de elegir un archivo.
- **Plan de mejoras** en `docs/ROADMAP.md`. Todo lo anterior se verificó en el simulador de iOS con Maestro.

- **Motor de sugerencias revisado con un banco de pruebas real** (`suggestCorpus.test.ts`, más de 120 descripciones en español colombiano e inglés):
  - Más palabras, marcas y jerga: D1, Éxito, Juan Valdez, Frisby, Enel, Vanti, Claro, Smart Fit, SOAT, 4x1000, corrientazo, polas, guayos…
  - Tipos nuevos: mantenimiento del carro, seguros, aseo y hogar, regalos, viajes, comisiones del banco, donaciones y juegos.
  - Tolera un error de una letra ("almuerso", "gasolna") solo si ninguna palabra bien escrita coincide. "uñas" ya no se confunde con "unas".
  - Ante un empate gana la frase más larga ("mercado libre" son compras online). Un nombre de subcategoría en la descripción solo gana si encaja con lo que describe.
  - Palabras ambiguas con su sentido de todos los días: "tenis" son zapatos, "recarga tullave" es transporte, la empanada es un antojo.
- **El formulario avanzado sigue la descripción** mientras no elijas a mano (como el rápido). Ya no deja marcada la primera subcategoría (por ejemplo "Mercado") cuando la sugerencia es otra.
- **El buscador de categorías usa el motor:** "almuerzo" muestra "Sugerido: Alimentación · Almuerzo" o "+ Crear…".

- **Sugerencias más cercanas a cómo piensa una persona:**
  - Una subcategoría que significa otra cosa nunca se queda con un gasto por historial: un almuerzo no va a "Mercado" (el mercado de la casa) ni a "General".
  - El historial solo cuenta en subcategorías que encajan con el gasto o en nombres propios del usuario ("Donde Rosa") (`subAccepts`).
  - Almuerzo, desayuno y cena se crean con su propio nombre (*Alimentación · Almuerzo*). Lo genérico (pizza, restaurante) va a *Comidas*. "lunch" y "almuerzo" cuentan como lo mismo.
  - Una categoría llamada "Mercado" ya no se toma como lugar para comidas.
  - La revisión de Historial propone sacar un almuerzo de *Alimentación · Mercado* (`noteFitsSub`).

- **Revisar categorías en Historial:**
  - Rumi lee las descripciones de los gastos guardados y muestra los que parecen mal ubicados, por ejemplo un almuerzo en "Gastos adicionales" (`findMisfiledSpends`).
  - Cada uno ofrece Mover (o Crear y mover) y Dejar así. Lo que dejas así no vuelve a salir (`categoryReviewDismissed`).
  - "Mover todos" crea cada subcategoría que falte una sola vez (`planReviewMoves`).
  - No propone cambios dentro de la categoría correcta, ni en créditos ni en gastos sin descripción. La sección se oculta si no hay nada que revisar.
- **El historial de descripciones cuenta gastos, no palabras:** un solo gasto "cancha de fútbol" ya no vale por dos votos. Al revisar, un gasto no cuenta como evidencia de sí mismo.

- **La descripción ubica el gasto:**
  - Al escribir "almuerzo", "uber", "gasolina" o "fútbol", Rumi propone la subcategoría (`suggestCategory`, `src/utils/suggestCategory.ts`). En el registro rápido la aplica sola mientras no elijas una a mano, y si no existe la crea al guardar (por ejemplo *Deporte · Fútbol*). En el guiado y el avanzado aparece "Usar" o "Crear y usar".
  - El tipo de gasto decide la categoría y el historial solo elige la subcategoría dentro de ella. Así un almuerzo va a Alimentación aunque antes se hayan guardado almuerzos en "Gastos adicionales".
  - Funciona igual en español e inglés. Lo que crea lleva el nombre en el idioma de la app y se reconoce la próxima vez.
- **Un gasto necesita de dónde salir:**
  - Solo se ofrecen cuentas con saldo, y una cuenta no puede quedar en negativo (`fundsShortfall`, `liquidPocketsForPay`). Si todas están en cero, aparece un aviso con "Registrar ingreso".
  - Las tarjetas de crédito no se bloquean. El onboarding y la guía lo explican.
- **Plan más simple:**
  - El tope se define en la fila de la subcategoría, ya no en una sección al fondo.
  - Las categorías se renombran, mueven y juntan sin perder movimientos (`useSpendTreeEdit`). Borrar una con movimientos pregunta primero a dónde pasan.
  - Con 6 categorías o más aparecen como chips y hay un buscador.
  - Un crédito pagado se marca "Pagada" ese mes y desaparece el mes siguiente.
- **Selector de cuentas en dos pasos:** primero el tipo (Efectivo, Bancos, Billeteras, Ahorros, Tarjetas) y después cuál. Una vez elegida, ocupa una sola línea.
- **Historial:** "Gastado por categoría" en el resumen de cada mes.
- **Pregúntale a Rumi:** una categoría propia ("Deporte") gana sobre un sinónimo interno que comparte la palabra. Antes "deporte" solo contaba lo que estaba ligado a salud.

- **"Cómo usar Rumi" al día:**
  - Paso 2: recordatorios sugeridos que no avisan lo ya pagado.
  - Paso 5: aviso un día antes de cada vencimiento.
  - Paso 6: nuevos ejemplos de preguntas y la vista de lo que Rumi entendió.
  - El README también. El onboarding no cambia: no toca recordatorios ni preguntas.

- **Un recordatorio llega una sola vez:**
  - Dos sincronizaciones que se solapaban (guardar un recordatorio y volver a la app) veían el mismo aviso como pendiente y lo programaban dos veces. Ahora `syncPlannedReminders` corre de a una.
  - Un concepto ligado a una deuda con aviso de vencimiento ya no avisa por su cuenta (`planAllReminders`).
  - Los avisos de deuda también ponen el globo con el número en el ícono.
  - Pruebas con un sistema de notificaciones simulado (`notifications.test.ts`).

- **Recordatorios semanales y el último día del mes:**
  - La frecuencia ahora es diaria, semanal (eliges el día de la semana) o mensual. En la mensual se puede elegir "Último día", que cae el 28, 29, 30 o 31 según el mes.
  - El semanal no avisa si ese concepto ya se registró en los 6 días anteriores, por ejemplo si hiciste el mercado el jueves.
  - Nuevos campos en `ReminderRule`: `weekday` y `lastDay`. La frecuencia se lee con `reminderFrequency`.

- **Recordatorios sugeridos en Plan:**
  - Los pagos que haces cada mes y aún no tienen recordatorio aparecen en "Te sugerimos", con el día habitual y el monto. Salen de "Pagos a vigilar" y nunca incluyen hormigas.
  - "Recordármelo" crea un recordatorio mensual el día anterior, a las 9:00. "Ahora no" lo descarta para siempre (`reminderSuggestionsDismissed`).
  - Con la sección plegada, el resumen dice cuántas sugerencias hay.

- **El vencimiento de una deuda ya no se corre al día del pago:**
  - Antes, pagar el 8 una cuota del 20 dejaba el próximo vencimiento el 8 del mes siguiente.
  - Ahora cada pago cubre el vencimiento más cercano (con 10 días de margen para pagos atrasados) y la fecha pasa al siguiente con el mismo día de pago.
  - Un segundo pago o abono en el mismo ciclo no adelanta otro mes.
  - Deshacer o editar el pago devuelve la fecha (`nextDueAfterPayment` / `dueBeforePayment` en `payDay.ts`).

- **Recordatorios de deudas en Plan:**
  - Cada deuda activa (cuota o tarjeta) avisa la mañana anterior a su vencimiento, a las 9:00: "Mañana vence el pago de Moto: $300.000".
  - No avisa si ese mes ya está pago. Un pago parcial recuerda lo que falta, y en tarjetas sin cuota fija cualquier pago del mes cuenta.
  - Vienen activados. En "Cuotas y deudas" se apagan uno por uno (`debtRemindersOff`).
  - Al tocarlo se abre el pago de esa deuda con la cuota sugerida.
- **Conceptos hormiga fuera del selector de recordatorios**, porque no se pagan con calendario.
  Los pagos que se repiten salen primero, y un recordatorio nuevo empieza mensual, en el día en que sueles pagarlo.

- **Recordatorios de Plan que saben si ya pagaste:**
  - Antes eran repeticiones fijas del sistema.
  - Ahora `ReminderScheduler` programa avisos con fecha (7 días para los diarios, 3 meses para los mensuales).
  - Se replanifican al abrir la app y al registrar un movimiento, aplicando solo lo que cambió.
  - El mes ya pagado no avisa y un pago parcial recuerda lo que falta.
  - El diario no avisa si ese concepto ya se registró hoy.
- **Monto habitual en el aviso:** "¿Ya pagaste la administración? Suele ser $300.000." Sale de "Pagos a vigilar" o de la mediana de meses o pagos anteriores.
  Al tocarlo, Agregar abre con ese monto ya puesto.
  Si los montos están ocultos (ojo), el aviso no lleva monto.
- La lógica está en `src/utils/reminderPlan.ts`, con pruebas.
  `useSettings` solo guarda las reglas y `ReminderHygiene` se reemplazó por `ReminderScheduler`.

- **Pregúntale a Rumi entiende más periodos:** "la semana pasada", "últimos 7 días", "hace 15 días" y "el fin de semana".
  Antes estas frases se respondían en silencio con el periodo por defecto.
- **Comparar un concepto:** "¿café vs el mes pasado?" compara el café de ambos meses, y "¿gasté más esta semana que la pasada?" también se reconoce.
  La semana se compara contra el lunes a domingo anterior, cortado al mismo tiempo transcurrido.
- **Varios conceptos a la vez** ("café y delivery") y **búsqueda en notas** cuando la palabra no es un concepto ("¿cuánto gasté en pizza?").
- **Ahorro negativo con palabras claras:** "Gastaste X más de lo que te ingresó" en vez de "Ahorraste −X".
  "¿Cuánto me queda?" responde primero con el disponible de hoy y luego con cómo cerraría el mes.
- **Proyección del mes más precisa (`projectMonth`):**
  - El ritmo diario mezcla el mes actual con el de los últimos 3 meses, y el mes actual pesa más a medida que avanza.
  - Respeta los hábitos por día de la semana, por ejemplo sábados más caros.
  - Las compras puntuales (muy por encima de lo normal y sin parecidas en su concepto) cuentan una sola vez y no se extrapolan.
  - Con historial previo, la estimación deja de marcarse como "temprana".
- **Motor de preguntas reorganizado en `src/utils/ask/`** (antes era una función de ~800 líneas en `smartInsights.ts`):
  - `parse.ts` convierte la pregunta en periodo, conceptos, método de pago e intenciones, sin calcular nada.
  - `handlers.ts` tiene un manejador por intención; su orden en `HANDLERS` es la prioridad del motor.
  - `lexicon/es.ts` y `lexicon/en.ts` guardan las palabras clave por idioma.
  - `period.ts`, `categories.ts`, `signals.ts`, `ledger.ts`, `percent.ts`, `planning.ts` y `suggestions.ts` agrupan lo demás.
  - `smartInsights.ts` queda solo con las tarjetas de Insights y reexporta el motor.
- **`askRumi` devuelve una respuesta estructurada:** texto, qué entendió (concepto y periodo), qué manejador respondió, los movimientos detrás y preguntas de seguimiento.
  `answerFinanceQuery` sigue devolviendo solo el texto.
- **Pregúntale a Rumi en Insights:**
  - Muestra "Entendí: Café · Este mes".
  - "Ver N movimientos" despliega los movimientos que suman la respuesta.
  - "Sigue preguntando" ofrece chips de seguimiento.
  - Las preguntas y las tarjetas usan solo tus movimientos, como el resto de la pantalla.
  - Las tarjetas ya no se recalculan en cada render.
- **Tabla de pruebas del motor** (`src/utils/ask/__tests__/askRumi.test.ts`): unas 20 preguntas con la intención y el periodo esperados.
- **Publicar APK no reutiliza builds viejos:** `publish-apk-lan.sh` se niega a publicar una APK más antigua que el último commit, porque una compilación fallida dejaba la anterior con el nombre del commit nuevo.
  Para forzarlo: `RUMI_PUBLISH_STALE=1`.

## 2026-10-05

- **APK más liviano: de 24.6 MB a 21.9 MB.** El APK llevaba 57 fuentes y ahora lleva 8.
  Las fuentes se importan por peso (`@expo-google-fonts/dm-sans/400Regular`…) y los íconos por familia (`@expo/vector-icons/MaterialCommunityIcons`), porque el índice del paquete metía las 18 variantes y las 19 familias.
  Ionicons se cambió por MaterialCommunityIcons, y el nuevo `AppSymbol` usa SF Symbols en iOS y MaterialCommunityIcons en Android.
  `ensure-android-release-props.sh` limpia los recursos generados por Gradle antes de cada APK, que arrastraban fuentes de builds viejos.
- **Código sin uso eliminado:** `LanguageSwitcher`, `SummaryCard`, `src/data/storage.ts` (la migración vive en `financeStorage`) y los restos de la plantilla de Expo (`components/`, `constants/`, `SpaceMono`).
- **Pagos a vigilar aprende tus pagos mensuales:** busca en los últimos 6 meses los conceptos que pagas una o dos veces al mes (administración, recibos, seguro de la moto…), en al menos 2 meses y con un pago reciente.
  Deja fuera los gastos de todos los días (más de 2 pagos al mes) y los marcados como hormiga.
  Cuando pagas uno este mes pasa a "Ya pagados" con lo que realmente pagaste; varios pagos al mismo concepto se suman ("2 pagos").
  Lo pendiente muestra el total típico del mes, y una cuota con abono parcial dice "Llevas $X de $Y" y cuánto falta.
  La proyección del mes ahora suma solo lo que falta por pagar.
- **Una sola fuente de colores:** `palette` (nombres antiguos) se construye ahora desde `src/theme/tokens.ts`, así que las pantallas viejas ya no pueden quedar con otro tono.
  Se quitaron colores sin uso (`bgDeep`, `surface`, `accentGlow`, `coral`), y el teal para texto y el color de sombra pasan a ser tokens.
- **Patrimonio dividido:** `wealth.tsx` pasa de 1 472 a 218 líneas, sin cambios de comportamiento.
  Las piezas están en `src/components/wealth/`: `PocketsSection` (cuentas), `DebtCard`, `DebtForm` con `useDebtForm`, `OptionChips` y `styles`.
  Los cálculos del día de pago están en `src/utils/payDay.ts`, con tests.
- **Estados vacíos con un siguiente paso:** nuevo componente `EmptyState` (ícono, título, texto y una acción).
  Historial sin movimientos ofrece "Registrar un gasto"; en un mes pasado sin movimientos solo lo dice.
  Análisis sin datos explica qué va a mostrar y ofrece la misma acción.
- **Texto grande del sistema:** el texto normal crece hasta 1.8×; los títulos, montos y etiquetas de pestañas hasta 1.3×, y los montos que se escriben hasta 1.2×.
  Así con tamaños de accesibilidad nada se sale de la pantalla (`maxFontSizeMultiplier`, validado con la documentación de React Native en Context7).
- **Ícono con la R de Rumi:** el sello del billete coral lleva una "R" en Fraunces, como el monograma de un billete; la carita sale del ícono porque se veía genérica.
  La cara vive solo en la animación de inicio: la R se desvanece y en el mismo sello aparecen los ojos, el guiño y la sonrisa.
  El generador escribe `splash-blank.png` (billete sin sello) y `splash-monogram.png` (solo la R) para esa transición, y `splash-icon.png` con la R para el splash nativo.
- **Borrar con Deshacer:** borrar un movimiento ya no pide confirmación; se borra al momento y la tarjeta inferior muestra "Movimiento borrado" con un botón **Deshacer** durante 6 segundos.
  Deshacer devuelve el movimiento con su mismo id y fecha, y reaplica su efecto en saldos y deudas (`restoreTransaction`).
- **Inicio más simple:** sin la línea "Espacio de gastos de…".
  La billetera flotante de la cabecera se mantiene: abre el desglose de efectivo, bancos y billeteras.
  "Merece atención" solo aparece cuando hay topes superados, y abierta.
  "Pagos a vigilar" se oculta si no hay pagos previstos.
  Orden: el mes, el registro rápido, las alertas, los pagos y al final los consejos.
- **Topes en 0 %:** en Plan solo se listan con barra los topes que ya tienen gasto; los que no, van en una línea ("3 topes sin gastos aún: …").
- **APK por LAN:** `publish-apk-lan.sh` publica el APK más reciente entre la carpeta de caché y `android/app/build`.
  Después de un `expo prebuild` se estaba publicando el APK anterior, y por eso en Android no se veía el logo nuevo.
- **Logo nuevo, billetes en abanico:** el billete petróleo va detrás y el coral delante, los dos con borde y sello como un billete real.
  El sello del billete coral lleva la cara de Rumi, como el retrato de un billete.
  Los billetes cruzados en X se leían como "cancelar" o como una curita.
  Todo sale de `scripts/generate-papel-icon.swift`: ícono de iOS (claro, oscuro y tintado), ícono adaptativo de Android (frente, fondo y monocromo), ícono de notificación, favicon y splash.
  El splash animado dibuja los ojos, el guiño y la sonrisa sobre el sello del billete.
- **Agregar abre directo el gasto rápido:** el "+" abre el formulario de una pantalla (monto, en qué, de dónde, guardar) en lugar de las tarjetas "¿Qué pasó?".
  Arriba hay un selector Gasto | Ingreso | Mover | Deuda: los otros tipos abren el modo guiado en su primera pregunta, y "Atrás" vuelve al gasto rápido.
  Las plantillas y el modo guiado quedan en un enlace bajo el botón de guardar.
  Pagar una deuda desde Patrimonio y los recordatorios siguen entrando directo a su flujo.
- **Contraste (WCAG AA):** el coral de acción pasa de `#FF6B4A` a `#CF3E1E`, con un contraste de 4.8:1 con texto blanco (antes 2.8:1).
  El rojo de error pasa a un carmesí (`#B3263F`) para que no se confunda con el coral.
  El verde de éxito pasa a `#1A8158`, y el texto teal usa `palette.tealText` (`#1E7F75`); el teal claro queda solo para fondos e íconos.
  Los colores de las categorías no cambian.
- **Texto mínimo de 12px:** etiquetas de pestañas, insignias y encabezados pequeños suben de 9–11px a 12px.
- **Modo claro fijo:** `userInterfaceStyle: light` (`app.json`, `Info.plist`, Android `strings.xml`).
  Así el teclado y las cabeceras nativas ya no salen oscuros sobre pantallas claras.
- **Inicio:** mientras carga, Ingresos, Gastos y Ahorro muestran una barra en lugar de "$0".
- **Lectores de pantalla:** los botones tienen rol de botón, y los chips y opciones anuncian si están seleccionados.
  Guiado/Avanzado se anuncia como pestañas y los recordatorios como opciones de radio.
  En la hoja para elegir subcategoría de recordatorios, VoiceOver ya puede llegar a cada fila (antes leía toda la hoja como un solo elemento).

## 2026-10-04

- **Teclado sobre las cajas de texto:** el campo con foco siempre sube por encima del teclado.
  Ahora se tiene en cuenta el borde de la hoja o modal (no solo el teclado), se vuelve a revisar al pasar de un campo a otro con el teclado abierto, y los campos de varias líneas muestran su parte de arriba.
  El onboarding y la hoja de repetir gasto usan el mismo scroll seguro (antes la hoja subía a la nota aunque el foco estuviera en "nueva billetera").
  En iOS ya no queda una altura de teclado fantasma al cerrarlo.

## 2026-10-03

- **Diálogos propios (`appAlert`):** todos los `Alert.alert` nativos se cambiaron por un diálogo con el estilo de Rumi.
  Tiene un icono con tono (peligro, aviso, éxito, info), título en Fraunces y botones de la app (rojo para acciones destructivas).
  Un host vive en la raíz y otro dentro de la pantalla Agregar, porque en iOS esa pantalla es un modal nativo.
- **Borrar movimiento:** el diálogo muestra el movimiento (icono, categoría, nota/tipo, fecha y monto) y explica que el saldo se ajusta y no se puede deshacer.
- **Confirmación al guardar:** la alerta nativa ("Listo / OK") se cambió por una tarjeta animada (`SaveToast`).
  Muestra el icono y el color de la categoría, el monto guardado y el total del día, tiene una barra de cierre y vibra al aparecer.
  Se cierra sola o al tocarla.
  Aparece abajo, sobre la barra de pestañas, para que el banner de la notificación del sistema (arriba) no la tape.
- **Editar movimiento:** las categorías se eligen en dos pasos, como en Agregar.
  Primero una fila horizontal de categorías y luego solo sus subcategorías, con buscador cuando hay más de 10.
- **Datos cifrados:** los datos de dinero se guardan cifrados y los movimientos se separan por mes.
  Solo se cifra si una prueba de ida y vuelta sale bien; si no, los datos quedan en texto plano.
  Se arregló que Home se quedara cargando cuando no había movimientos.
- **Sistema de diseño:** tokens de tema (`src/theme`), primitivas de UI y DM Sans Bold.
  Home tiene un hero petróleo con el disponible y cuerpo crema; las pestañas comparten el encabezado petróleo.
- **Navegación:** barra de pestañas clara con Agregar en el centro; el ojo de privacidad pasa a los encabezados.
  El avatar abre una hoja de Ajustes agrupada y las alertas vienen apagadas por defecto.
- **Onboarding:** elegir gastos hormiga, ver el saldo y registrar un primer gasto.
- **Plan:** límites y gastos hormiga agrupados por categoría. **Patrimonio:** primero se crea y luego se listan las cuentas por tipo.
- **Splash:** la sonrisa se dibuja como un arco con puntas afinadas. Las pestañas abren sin parpadeo la primera vez.
- **APK en LAN:** script `npm run android:apk:lan`, que sirve cada build con un nombre único.

## 2026-10-02

- **Nombre:** todo se renombró de Billing a Rumi; el repo y la política de privacidad apuntan a `sotico91/RumiApp`.
- **Versión:** la app se versiona como v1.0 y la versión aparece en el pie de Plan.
- **iOS:** bundle id `com.sotico91.rumi`.
  Se arregló que la app se congelara en iOS 27: los modales se dibujan en una capa raíz (`ModalHost`) en lugar de RN Modal.
- **Respaldos:** respaldos y almacenamiento más robustos, con tests.
  En Android los respaldos y CSV se comparten como archivos reales, con nombre `Rumi_<Nombre>_<YYYY-MM-DD_HH-mm>.json`.
- **Cálculos:**
  - Se corrigió el manejo de USD y el redondeo de centavos.
  - Se arreglaron cálculos engañosos en Entender.
  - Ahora hay proyección de fin de mes y consejos de compra y recorte en Pregúntale a Rumi.
- **Idioma:** categorías y subcategorías por defecto se traducen al cambiar de idioma. Se pulió el texto en inglés.
- **Agregar:**
  - Registro de gasto en una sola pantalla.
  - Volvieron las tarjetas "¿Qué pasó?" y "Gasté" abre el formulario rápido.
  - Se preselecciona la última subcategoría.
  - Los selectores de categoría escalan a muchas categorías con buscador y una sola fila.
- **Home:** gira en torno a "cómo voy este mes"; "pagos a vigilar" están ordenados y la lista "Hoy" se quitó.
- **Primer uso:** onboarding de 3 pasos y 2 coach marks.
- **Patrimonio:** títulos legibles, inversiones con nombre y varias por usuario.
- **Categorías:** tienen iconos y las subcategorías pueden tener su propio color.

## 2026-09-24 a 2026-10-01

- **Deudas:**
  - Los préstamos pagados quedan en Actividad.
  - La app pregunta si un pago extra salda la deuda.
  - Los pagos de deuda se confirman con una notificación.
  - Tarjetas y credicheque aceptan pago total.
- **iOS 27:** React Native arranca desde un scene delegate y el boot splash guiña y sonríe.
- **Bolsillos:**
  - Los gastos pueden salir de cualquier bolsillo.
  - Los saldos se reconstruyen desde el libro de movimientos.
  - Los saldos son editables en Patrimonio.
- **Tarjetas:** los cargos con tarjeta cuentan como gasto sobre el cupo; el efectivo solo se mueve al pagar la tarjeta.
  Tarjetas y préstamos van separados en Patrimonio.
- **Recordatorios:** sugieren un recorte semanal suave de gastos hormiga, y los de facturas nombran el concepto.

## 2026-09-02 a 2026-09-15

- **Billeteras:** Nequi, Daviplata, etc. son billeteras virtuales con nombre y saldo propio, sin límite de cantidad.
  Se pueden renombrar o eliminar.
- **Sobregiros:** ya no hay sobregiros de la cuenta principal si quedan saldos en billeteras o ahorros.
- **Entender:** responde sobre otros meses y años.
- **Face ID:** no se pide en saltos de un minuto, pero siempre después de cerrar la app.
- **Rumi:** la app pasó a llamarse Rumi, con la marca crema de billetes cruzados.
  Diario de registro de 14 días y guía "Cómo usar".

## 2026-08-10 a 2026-08-29

- **Base:**
  - App Expo + iOS nativo con Home, Plan, Actividad, Entender y Patrimonio.
  - Privacidad de montos.
  - Predicciones de gasto mensual, respaldo y restauración, bloqueo con Face ID / huella.
- **Android:** ruta de build para Android y APK.
- **Gastos de un toque:** chips en Home ordenados por frecuencia, con repetición por subcategoría.
- **Notificaciones:** confirmaciones sin duplicados y con ids únicos en Android.
- **Tiendas:** preparación para App Store y Play Store, con la política de privacidad dentro de la app.
