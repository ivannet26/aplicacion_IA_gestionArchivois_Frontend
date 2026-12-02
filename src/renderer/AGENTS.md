# Sistema de Diseño Base — GM Workspace Frontend

Aplica el sistema de diseño base de GM Workspace (**"Elevación Tonal Mate + Cápsulas Táctiles iOS"**) definido en `src/renderer/src/assets/main.css` en toda pantalla, módulo o componente de `desktop/src/renderer/`.

## 1. Escalera Tonal Monocromática (Prohibido mezclar paletas externas)

- Mantén siempre el matiz y saturación del tema activo (`emerald` por defecto, `sky`, `violet` y modo `light`). Está **prohibido** introducir colores hexadecimales de otros temas (p. ej. grises/azules de Tokyo Night como `#111520`, `#141824`), pozos negros (`bg-black/30`, sombras internas pesadas) o blancos lavados (`bg-white/15`, degradados brillantes tipo tubo metálico).
- **Contenedor principal (L1):** `border-[var(--border-tonal)] bg-[var(--surface-l1)]` en modo oscuro (`border-slate-200 bg-white/85` en modo claro).
- **Inputs, composer wells y rieles segmentados (L2):** usa `.vol-well-dark` / `.vol-well-light` y `.vol-track-dark` / `.vol-track-light` (`--surface-l2`).
- **Botones neutros y pastillas activas (L3 → L4 en hover):** usa `.vol-pill-dark` / `.vol-pill-light` (`--surface-l3` → `--surface-l4` con borde `--border-tonal-strong`).
- **CTAs principales y estados activos/suaves:** usa `.vol-accent-dark` / `.vol-accent-light` y `.vol-soft-accent-dark` / `.vol-soft-accent-light`.

## 2. Geometría y Estructura

- Todos los botones, badges de estado y selectores usan formato píldora (`rounded-full`) junto con `.tactile-btn`.
- Los contenedores tipo composer utilizan `rounded-[22px]`.
- Evita anidar tarjetas con borde dentro de tarjetas; organiza las secciones dentro del marco principal mediante divisores sutiles (`divide-y divide-white/[0.05]` en oscuro y `divide-slate-200/90` en claro).

## 3. Transiciones Segmentadas (Física deslizante GPU)

- Todo selector segmentado de N opciones debe usar una grilla uniforme `relative grid grid-cols-N rounded-full p-1` sobre `.vol-track-*`, con un **único** indicador deslizante como primer hijo:
  ```tsx
  <span
    aria-hidden="true"
    className={`vol-segment-thumb ${isLight ? 'vol-pill-light' : 'vol-pill-dark'}`}
    style={{
      width: `calc((100% - 8px) / ${N})`,
      transform: `translate3d(${activeIndex * 100}%, 0, 0)`
    }}
  />
  ```
- Los `<button>` internos (`relative z-10`) solo animan el color del texto y la compresión táctil (`active:scale-[0.98]`), sin encender ni apagar bordes o fondos propios que provoquen parpadeo o saltos de 1px.

## 4. Retroalimentación Visual al Desarrollar UI

- Cuando implementes o ajustes estilos y componentes visuales, valida el resultado compilado en un navegador real (p. ej. Chrome DevTools MCP) inspeccionando contraste y alineación tanto en tema oscuro como en claro antes de dar la tarea por finalizada.
