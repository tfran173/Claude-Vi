# Claude Vi

**A Enhanced Chance To Use Claude At Its Best Look.** (Vi, de *visual*.)

Un mod para la app de escritorio de Claude Code que cambia cómo se ve y suena, y hace visible el trabajo de los subagentes.

## Qué incluye

### Tres temas, cada uno con su mascota en pixel art

| # | Tema | Estilo | Mascota |
|---|------|--------|---------|
| 1 | **Claude Enhanced** | Grises de Claude con aire retro | Pulpito naranja |
| 2 | **Tokyo Night** | Azules y violetas de anochecer, siempre oscuro | Pez koi azul entre algas |
| 3 | **Lofi Home** | Claro y acogedor: menta, cafés y blancos suaves, siempre claro | Gatito negro de ojos esmeralda |

- Las mascotas están animadas: una animación de reposo y otra de «trabajando» mientras Claude responde (el koi da vueltas rápidas, el gato teclea en su laptop, el pulpito piensa).
- Cada tema tiene un efecto distinto al mover y hacer click con el mouse.
- Cambia de tema con `/tema 1`, `/tema 2` o `/tema 3` (o por nombre).

### Panel de agentes en vivo
- Se abre solo mientras haya subagentes y se cierra unos segundos después de que terminan.
- Cada agente tiene su número (`#1`, `#2`…), su tipo, modelo, descripción, tiempo y **lo que está haciendo ahora** (por ejemplo «Leyendo archivo.ts»), con un avatar de la mascota en un color distinto para reconocerlo.
- Estados distintos: trabajando, listo (✓), falló (✕) y detenido.
- Si la pantalla no coloca el panel, las mismas filas aparecen sobre el cuadro de mensaje.

### Mascota reactiva
Cada mascota cambia de cara según el ánimo: feliz al terminar (ojos brillantes, mejillas, chispas), preocupada si falla una herramienta o hay un error (ojos grandes, cejas, gotita y «!») y dormida con «zZ» tras unos 5 minutos sin actividad. Mientras trabaja, el pulpito mueve la mirada de lado a lado.

### Tema automático
`/tema auto` pone Lofi Home de 7 a 19 h y Tokyo Night el resto del día. `/tema auto off` lo apaga; elegir un tema a mano también.

### Barra de tareas
Una barra de progreso sobre el cuadro de mensaje (`▰▰▰▱▱ 2/5 · tarea actual`) mientras la lista de tareas de Claude tiene trabajo pendiente.

### Sonido
Cada tema tiene su propio ambiente suave y sonidos de acción: un «tic» cremoso al enviar y al usar herramientas, click sobre el fondo, y alertas al terminar un turno, al pedir permiso y en errores. Cuando un subagente termina suena un aviso aparte. **Se activa con el botón del altavoz en la barra de título de la app.**

## Instalación

En una terminal, en el prompt de una sesión de Claude Code:

```
/plugin install claude-skins --marketplace tfran173/claude-vi
```

O desde un shell:

```
claude plugin install claude-skins --marketplace tfran173/claude-vi
```

Responde `y` a *Add marketplace?* y elige el alcance (el de usuario es el primero). En la app de escritorio, donde `/plugin` no corre: pulsa **+** junto al cuadro de mensaje, luego **Plugins**, **Add marketplace** con `tfran173/claude-vi` y por último **Add plugin**.

El mod se llama `claude-skins` por dentro; **Claude Vi** es su nombre.

## Uso

| Comando | Qué hace |
|---------|----------|
| `/tema` | Lista los temas y dice si el modo automático está encendido |
| `/tema 1` · `/tema 2` · `/tema 3` | Elige un tema (también por nombre: `enhanced`, `tokyo`, `lofi`) |
| `/tema auto` | Lofi de día, Tokyo Night de noche |
| `/tema auto off` | Apaga el modo automático |

## Notas
- Pensado para la **app de escritorio**: los fondos, las mascotas, el panel con avatares y el sonido se dibujan allí. En una terminal se ven solo las partes de texto.
- Los efectos de mouse usan shaders; si la app no los ejecuta (sin GPU, «reducir movimiento»), se ve la escena sin el efecto.
- El sonido lo fabrica la app a partir de números; el aviso de subagente terminado usa un clip corto incluido en `sounds/`.

## Desarrollo

Las partes de lógica pura tienen pruebas:

```
node --test tests/*.check.ts
```
