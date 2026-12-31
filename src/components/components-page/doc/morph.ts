/** Makes `el` the same as `next`, and keeps every part that is in both. So a change of class goes over from one to the other. */
export function morph(el: Element, next: Element, top = true) {
  if (!top) {
    for (const { name } of [...el.attributes]) if (!next.hasAttribute(name)) el.removeAttribute(name);
    for (const { name, value } of [...next.attributes]) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }
  const [a, b] = [[...el.childNodes], [...next.childNodes]];
  if (a.length !== b.length || a.some((n, i) => n.nodeName !== b[i].nodeName)) return el.replaceChildren(...b);
  a.forEach((n, i) => {
    if (n.nodeType === 1) morph(n as Element, b[i] as Element, false);
    else if (n.nodeValue !== b[i].nodeValue) n.nodeValue = b[i].nodeValue;
  });
}
