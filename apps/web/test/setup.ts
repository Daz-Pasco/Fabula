import { toast } from "@fabula/ui/primitives/toaster";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}

globalThis.__UI_SDK_STRICT__ = true;

HTMLElement.prototype.showPopover = () => {};
HTMLElement.prototype.hidePopover = () => {};
Element.prototype.getAnimations = () => [];
Element.prototype.scrollIntoView = () => {};
Element.prototype.checkVisibility = () => true;
const emptyRects = () => Object.assign([] as DOMRect[], { item: () => null });
Element.prototype.getClientRects = emptyRects;
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
window.scrollTo = () => {};
Element.prototype.scrollTo = () => {};
Element.prototype.scrollBy = () => {};
Range.prototype.getBoundingClientRect = () => new DOMRect();
Range.prototype.getClientRects = emptyRects;
Object.defineProperty(document, "fonts", { value: new EventTarget() });
window.matchMedia ??= (query) =>
  Object.assign(new EventTarget(), {
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
  });
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent:
      "[popover] { display: block !important } .invisible { visibility: hidden }",
  }),
);

afterEach(() => {
  toast.dismiss();
  cleanup();
  document.body.replaceChildren();
  localStorage.clear();
});
