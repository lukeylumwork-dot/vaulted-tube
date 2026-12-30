/** Pretends the owner switched away from this tab, or back to it. */
export const setTabHidden = (hidden: boolean) => {
  Object.defineProperty(document, "visibilityState", { value: hidden ? "hidden" : "visible", configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
};
