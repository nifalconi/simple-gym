# Simple Gym

Rutinas de gimnasio en el teléfono: te dice qué toca hoy, cuánto levantaste la última vez y cuánto descansar. PWA, sin cuenta y sin internet.

- **Cardio diario:** la meta sube 1 minuto por día (hasta 45) y baja 20 % si terminaste agotado o pasó una semana.
- **Elongar:** antes y después, con los movimientos a la vista.
- **Pesas:** cada día puede tener una rutina fija, nada o «la que toque» (la que llevás más tiempo sin hacer).
- **Pesos:** si completaste todas las series, sube; si no, repite. Tras 14 días sin hacer un ejercicio baja 10 %, y tras 28, 20 %.
- **Descanso:** cronómetro después de cada serie. El aviso suena con la app abierta.
- **Datos:** en `localStorage`. Opcional: sincroniza `gym.json` con un repo privado de GitHub.

## Sincronizar

Creá un token *fine-grained* limitado a un solo repo privado, con permiso **Contents: Read and write**, y pegalo en Ajustes. Queda en el `localStorage` del teléfono, que comparten todas las páginas del mismo dominio: por eso el token debe servir solo para ese repo.

## Desarrollo

```bash
npm install
npm run dev
npm test
npm run build
```

Cada push a `main` publica en GitHub Pages. Basada en [simple-app-template](https://github.com/nifalconi/simple-app-template). Licencia CC BY-NC-SA 4.0.
