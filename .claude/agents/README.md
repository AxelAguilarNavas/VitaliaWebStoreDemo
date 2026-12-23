# Equipo de agentes — Vitalia Web Store

Siete subagentes de proyecto (`.claude/agents/*.md`) para construir la página de ventas demo de Vitalia
conectada a Nexora Hub.

| Agente | Archivo | Rol en una frase |
|---|---|---|
| **PO** | `po.md` | Decide qué fase toca y qué agente actúa. No escribe código. |
| **Arquitecto** | `arquitecto.md` | Define y audita atomicidad, reutilización y seguridad. |
| **Planificador** | `planificador.md` | Convierte una fase en tareas atómicas con criterio verificable. |
| **UX/UI** | `ux-ui.md` | Construye pantallas React reutilizables y las verifica en el navegador. |
| **Codificador** | `codificador.md` | Implementa el backend (Express, HMAC, reintentos). |
| **QA** | `qa.md` | Prueba contra el criterio; reporta, no corrige. Solo QA marca `verified`. |
| **Documentador** | `documentador.md` | Mantiene `docs/` solo con lo que QA verificó. |

## Orden de ejecución

```
PO (fase + brief)
  └─▶ Arquitecto (si hay normas nuevas)
        └─▶ Planificador (tareas atómicas)
              ├─▶ UX/UI ─────┐ (en paralelo solo si son independientes)
              └─▶ Codificador ┘
                    └─▶ QA ── falla → vuelve al responsable
                          └─ pasa → Documentador → PO
```

## Quién invoca a quién
Ningún agente tiene la herramienta `Agent`. Cada uno termina con un bloque de traspaso y la **sesión principal**
despacha al siguiente.

## Tablero de tareas
Estados: `pending → in_progress → blocked → done → verified`. Solo QA llega a `verified`; solo Codificador/UX-UI
pasan a `done`; PO y Planificador crean tareas o las bloquean.
