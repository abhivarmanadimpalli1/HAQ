# Requested resource examples

These examples are excluded from the runnable offline build. They are integration work to complete when dependency installation is available, not evidence that these libraries are already installed.

## GSAP

`MeshHero.jsx` demonstrates a scoped, reduced-motion-aware entrance in the React frontend specified by `prompt.md`. Install the `gsap` dependency from the supplied [repository](https://github.com/greensock/gsap), pin the version and record its license before integrating. No extra animation package is needed for this example.

## React Bits

`PensionServiceCard.jsx` wraps SpotlightCard from the supplied [React Bits repository](https://github.com/DavidHDev/react-bits). Import the reviewed component and its corresponding CSS using that repository's documented installation flow. The local import path is a placeholder for the copied component, not an existing file. Keep the license and source revision. Verify the props against the installed revision; APIs may change.

## Toolcraft

The supplied [Toolcraft repository](https://github.com/pixel-point/toolcraft) is a starter and design-app toolkit, not a government-service API. Its relevant responsibility is a separate internal mesh/theme authoring utility. The documented setup command is:

```powershell
npx @pixel-point/toolcraft create
```

Run it in a separate empty authoring directory, not over this application. The repository includes its own dependency stack. No Toolcraft SDK imports are invented here. `mesh-asset-contract.json` records the intended output boundary: decorative SVG only, no citizen records.

After authoring and reviewing a mesh, export it to the product's `public/mesh.svg`, bundle it locally and keep Toolcraft out of the citizen runtime.
