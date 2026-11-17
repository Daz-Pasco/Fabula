interface TextMap {
  nodes: Text[];
  starts: number[];
  length: number;
}

function mapText(section: Element): TextMap {
  const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  const map: TextMap = { nodes: [], starts: [], length: 0 };

  while (walker.nextNode()) {
    const node = walker.currentNode;

    if (node instanceof Text) {
      map.nodes.push(node);
      map.starts.push(map.length);
      map.length += node.length;
    }
  }

  return map;
}

const maps = new WeakMap<Element, TextMap>();

function textMapOf(section: Element) {
  const known = maps.get(section);

  if (known) return known;

  const map = mapText(section);

  maps.set(section, map);

  return map;
}

function firstPassing(end: number, passes: (value: number) => boolean) {
  let low = 0;
  let high = end;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);

    if (passes(middle)) high = middle;
    else low = middle + 1;
  }

  return low;
}

function nodeWith({ starts, length }: TextMap, offset: number) {
  return (
    firstPassing(
      starts.length,
      (candidate) => (starts[candidate] ?? length) > offset,
    ) - 1
  );
}

export function elementAt(section: Element, offset: number) {
  const map = textMapOf(section);

  return map.nodes[nodeWith(map, offset)]?.parentElement;
}

export function wordElementAt(section: Element, offset: number) {
  const { nodes, starts } = textMapOf(section);
  const hasWord = (node: Text, from = 0) => /\S/.test(node.data.slice(from));
  const node =
    nodes.find((candidate, index) =>
      hasWord(candidate, Math.max(offset - (starts[index] ?? 0), 0)),
    ) ?? nodes.findLast((candidate) => hasWord(candidate));

  return node?.parentElement;
}

export function hasWordsOutside(
  section: Element,
  selector: string,
  start: number,
  end: number,
) {
  const { nodes, starts } = textMapOf(section);

  return nodes.some((node, index) => {
    const first = starts[index] ?? 0;

    return (
      first < end &&
      first + node.length > start &&
      /\S/.test(node.data.slice(Math.max(start - first, 0), end - first)) &&
      !node.parentElement?.closest(selector)
    );
  });
}

let probe: Range | undefined;

export function boxAt(section: Element, offset: number) {
  const map = textMapOf(section);
  const { nodes, starts } = map;

  probe ??= document.createRange();

  for (let index = nodeWith(map, offset); index < nodes.length; index += 1) {
    const node = nodes[index];
    const start = starts[index];

    if (!node || start === undefined) continue;

    for (let at = Math.max(offset - start, 0); at < node.length; at += 1) {
      probe.setStart(node, at);
      probe.setEnd(node, at + 1);

      const box = probe.getClientRects()[0];

      if (box?.height) return box;
    }
  }
}

export function firstCharacter(
  section: Element,
  passes: (box: DOMRect) => boolean,
) {
  return firstPassing(textMapOf(section).length, (offset) => {
    const box = boxAt(section, offset);

    return !box || passes(box);
  });
}

export function offsetOf(section: Element, node: Node, offset: number) {
  probe ??= document.createRange();
  probe.setStart(section, 0);
  probe.setEnd(node, offset);

  return probe.toString().length;
}

export function staticRange(
  section: Element,
  { start, end }: { start: number; end: number },
) {
  const map = textMapOf(section);
  const first = nodeWith(map, start);
  const last = nodeWith(map, end - 1);
  const startContainer = map.nodes[first];
  const endContainer = map.nodes[last];

  if (!startContainer || !endContainer) return null;

  return new StaticRange({
    startContainer,
    startOffset: start - (map.starts[first] ?? 0),
    endContainer,
    endOffset: end - (map.starts[last] ?? 0),
  });
}
