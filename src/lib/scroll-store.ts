/**
 * Tiny mutable store shared between sections. Never triggers React renders.
 */
export const scrollStore = {
  /** preloader finished and the hero intro may play */
  introDone: false,
};

type Listener = () => void;
const introListeners = new Set<Listener>();

export function onIntroDone(fn: Listener): () => void {
  if (scrollStore.introDone) {
    fn();
    return () => {};
  }
  introListeners.add(fn);
  return () => introListeners.delete(fn);
}

export function markIntroDone() {
  if (scrollStore.introDone) return;
  scrollStore.introDone = true;
  introListeners.forEach((fn) => fn());
  introListeners.clear();
}
