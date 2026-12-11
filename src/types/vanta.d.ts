// vanta ships plain JS; each effect is a factory taking the element, three.js and options
declare module "vanta/dist/vanta.*.min" {
  type VantaEffect = { destroy: () => void; resize: () => void; setOptions: (o: Record<string, unknown>) => void };
  const effect: (opts: Record<string, unknown>) => VantaEffect;
  export default effect;
}
