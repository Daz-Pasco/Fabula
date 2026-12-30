export function sectionTextIn(book: Element, index: number) {
  return book.querySelector(`[data-section-text="${index}"]`);
}

export function viewAround(section: Element) {
  return section.closest("[data-book-view]");
}

export function sectionTextAround(node: Node) {
  const element = node instanceof Element ? node : node.parentElement;
  const text = element?.closest<HTMLElement>("[data-section-text]");

  return text && { text, index: Number(text.dataset.sectionText) };
}
