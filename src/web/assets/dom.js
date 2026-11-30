/**
 * Small DOM helpers. No framework: the client builds native elements and sets text with
 * `textContent`, so user-supplied values can never be interpreted as markup.
 */

/**
 * Create an element.
 *
 * @param {string} tag
 * @param {object} [properties] `class`, `id`, `href`, `type`, `value`, `text`, `attrs`
 * @param {Array<Node|string|undefined|null>} [children]
 */
export function el(tag, properties = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined || value === null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'attrs') {
      for (const [name, attributeValue] of Object.entries(value)) {
        if (attributeValue === undefined || attributeValue === null || attributeValue === false) continue;
        node.setAttribute(name, attributeValue === true ? '' : String(attributeValue));
      }
    } else if (key in node) node[key] = value;
    else node.setAttribute(key, String(value));
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

/** Replace a container's content. */
export function replace(container, ...children) {
  container.replaceChildren(...children.flat().filter((child) => child !== undefined && child !== null));
}

/** A text node helper for template interpolation. */
export function text(value) {
  return document.createTextNode(String(value));
}

/** Set a busy state on a region and disable its controls. */
export function setBusy(region, busy) {
  region.toggleAttribute('aria-busy', busy);
  for (const control of region.querySelectorAll('button, input, select, textarea')) {
    control.disabled = busy;
  }
}

/** Move focus to an element that is not otherwise focusable (a message or a page heading). */
export function focusElement(node) {
  if (node === undefined) return;
  node.focus({ preventScroll: false });
}
