# andrusdiaz.dev

[andrusdiaz.dev](https://andrusdiaz.dev/) reúne los productos que construyo en Kaido, mi trabajo como SRE y los experimentos que publico desde Venezuela.

## Recorrido

- [Productos](https://andrusdiaz.dev/#proyectos) · Kaido, Pabilo y linko.store
- [Laboratorio](https://andrusdiaz.dev/#laboratorio) · [Rosa Eterna](https://rose.andrusdiaz.dev/), [AuraMesh](https://aura-mesh.andrusdiaz.dev/), [Crónicas del Slime](https://andrusdiaz.dev/#slime) y [Bombona Club](https://andrusdiaz.dev/#bombona)
- [Trayectoria](https://andrusdiaz.dev/#trayectoria) y [stack](https://andrusdiaz.dev/#stack)

Astro genera el sitio estático. TypeScript, Three.js, GSAP y Canvas animan el modelo de hardware y los experimentos. El control de movimiento permite pausar las animaciones y la página respeta la preferencia de movimiento reducido del sistema.

## Desarrollo

Con Node.js 22 y npm

```powershell
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

## Publicación

Al subir cambios del sitio a `main`, [GitHub Actions](.github/workflows/build-and-deploy.yml) valida y compila el proyecto, publica la imagen de Nginx y guarda su digest en Git. Flux aplica esa versión en Kubernetes. Los subdominios se despliegan por separado.

Consulta el [flujo de publicación](docs/ci-cd.md) y la [configuración de Kubernetes](k8s/README.md).

## Medios

Las capturas de Bombona Club, Crónicas del Slime y Planning Poker provienen de sus versiones públicas. El panel de observabilidad es un visual genérico, sin datos reales ni marcas, creado para representar el trabajo realizado con Grafana y Cloud Trace.
