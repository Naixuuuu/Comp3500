/**
 * Page-side probes for the accessibility measurement and the interface acceptance tests.
 *
 * Each probe is an independent read of the delivered page through the real browser: DOM, computed CSS,
 * the accessibility tree and real keyboard focus. Nothing here asserts; the probes return the facts and
 * the caller decides the status. That separation is deliberate — the measurement must be able to find
 * a failure, not be written to confirm the design.
 */

const SCREEN_SNAPSHOT = `(() => {
  const visible = (element) => {
    if (element === null) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
  };
  const describe = (element) => {
    if (element === null || element === undefined) return null;
    const text = (element.textContent || '').trim().replace(/\\s+/g, ' ');
    const tag = element.tagName.toLowerCase();
    const id = element.id ? '#' + element.id : '';
    const name = element.getAttribute('name');
    const type = element.getAttribute('type');
    let descriptor = tag + id;
    if (type) descriptor += '[' + type + ']';
    if (name) descriptor += '[name=' + name + ']';
    return { tag, id: element.id || null, type, name, text: text.slice(0, 120), descriptor, role: element.getAttribute('role') };
  };
  const labelOf = (field) => {
    if (field.labels !== undefined && field.labels !== null && field.labels.length > 0) {
      return [...field.labels].map((label) => (label.textContent || '').trim()).join(' | ');
    }
    const labelledBy = field.getAttribute('aria-labelledby');
    if (labelledBy) {
      return labelledBy
        .split(/\\s+/)
        .map((id) => (document.getElementById(id) || {}).textContent || '')
        .join(' ')
        .trim();
    }
    return field.getAttribute('aria-label');
  };
  const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) => ({
    level: Number(heading.tagName.slice(1)),
    text: (heading.textContent || '').trim().replace(/\\s+/g, ' '),
  }));
  const links = [...document.querySelectorAll('a')].map((anchor) => ({
    text: (anchor.textContent || '').trim().replace(/\\s+/g, ' '),
    aria: anchor.getAttribute('aria-label'),
    href: anchor.getAttribute('href'),
    visible: visible(anchor),
  }));
  const buttons = [...document.querySelectorAll('button')].map((button) => ({
    text: (button.textContent || '').trim().replace(/\\s+/g, ' '),
    aria: button.getAttribute('aria-label'),
    disabled: button.disabled,
    visible: visible(button),
  }));
  const fields = [...document.querySelectorAll('input, select, textarea')].map((field) => ({
    tag: field.tagName.toLowerCase(),
    id: field.id || null,
    type: field.getAttribute('type'),
    name: field.getAttribute('name'),
    autocomplete: field.getAttribute('autocomplete'),
    required: field.required,
    disabled: field.disabled,
    value: field.type === 'password' ? '' : field.value,
    label: labelOf(field),
    describedBy: field.getAttribute('aria-describedby'),
    visible: visible(field),
  }));
  const focusables = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
    .filter((element) => !element.disabled && visible(element) && element.getAttribute('tabindex') !== '-1')
    .map(describe);
  const counts = {
    img: document.querySelectorAll('img').length,
    svg: document.querySelectorAll('svg').length,
    canvas: document.querySelectorAll('canvas').length,
    video: document.querySelectorAll('video').length,
    audio: document.querySelectorAll('audio').length,
    iframe: document.querySelectorAll('iframe').length,
    objectEmbed: document.querySelectorAll('object, embed').length,
  };
  const animations = typeof document.getAnimations === 'function' ? document.getAnimations().length : -1;
  const active = document.activeElement;
  const countdownValue = document.querySelector('.countdown__digits');
  const countdownStyle = countdownValue === null ? null : getComputedStyle(countdownValue);
  const announcement = document.getElementById('announcer');
  const liveRegions = [...document.querySelectorAll('[role="alert"], [role="status"], [aria-live]')].map((element) => ({
    role: element.getAttribute('role'),
    live: element.getAttribute('aria-live'),
    text: (element.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 300),
    tag: element.tagName.toLowerCase(),
    id: element.id || null,
    visible: visible(element),
  }));
  const messages = [...document.querySelectorAll('[role="alert"], [role="status"]')].map((element) => ({
    role: element.getAttribute('role'),
    text: (element.textContent || '').trim().replace(/\\s+/g, ' '),
    focused: element === active || element.contains(active),
  }));
  const notes = [...document.querySelectorAll('.note')].map((note) => (note.textContent || '').trim().replace(/\\s+/g, ' '));
  const phaseBadge = document.querySelector('.phase-badge');
  const phaseParagraph =
    phaseBadge !== null && visible(phaseBadge)
      ? (phaseBadge.textContent || '').trim()
      : undefined;
  const mainChildren = [...document.querySelectorAll('#main h1, #main h2, #main section, #main form, #main p, #main ul, #main dl, #main fieldset')]
    .filter((element) => visible(element))
    .map((element) => {
      const rect = element.getBoundingClientRect();
      return { tag: element.tagName.toLowerCase(), top: Math.round(rect.top), text: (element.textContent || '').trim().slice(0, 60) };
    });
  return {
    url: location.href,
    hash: location.hash,
    title: document.title,
    lang: document.documentElement.lang,
    h1: [...document.querySelectorAll('h1')].map((heading) => (heading.textContent || '').trim()),
    headings,
    landmarks: {
      header: document.querySelectorAll('header').length,
      main: document.querySelectorAll('main').length,
      footer: document.querySelectorAll('footer').length,
      nav: document.querySelectorAll('nav').length,
    },
    links,
    buttons,
    fields,
    focusables,
    counts,
    animations,
    liveRegions,
    messages,
    notes,
    phase: phaseParagraph === undefined ? null : phaseParagraph,
    countdown: countdownValue === null ? null : (countdownValue.textContent || '').trim(),
    countdownStyle:
      countdownStyle === null
        ? null
        : {
            color: countdownStyle.color,
            backgroundColor: countdownStyle.backgroundColor,
            fontSize: countdownStyle.fontSize,
            fontWeight: countdownStyle.fontWeight,
          },
    footnote: (document.querySelector('.site-footer') || {}).innerText || null,
    headerState: (document.getElementById('sign-in-state') || {}).textContent || null,
    version: (document.getElementById('app-version') || {}).textContent || null,
    announcement: announcement === null ? null : (announcement.textContent || '').trim(),
    announcementAttributes:
      announcement === null
        ? null
        : { role: announcement.getAttribute('role'), live: announcement.getAttribute('aria-live') },
    fieldsetLegends: [...document.querySelectorAll('fieldset')].map((fieldset) => {
      const legend = fieldset.querySelector('legend');
      return legend === null ? null : (legend.textContent || '').trim();
    }),
    mainChildren,
    viewport: {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      horizontalScroll: document.documentElement.scrollWidth > window.innerWidth + 1,
      devicePixelRatio: window.devicePixelRatio,
    },
    active: describe(active),
    screenText: (document.getElementById('main') || {}).innerText || '',
    bodyText: document.body.innerText,
    skipLink: (document.querySelector('.skip-link') || {}).textContent || null,
  };
})()`;

export async function inspectPage(page) {
  return page.evaluate(SCREEN_SNAPSHOT);
}

/** Wait for the SPA to render a screen whose h1 matches (or whose countdown/phase exists). */
export async function waitForScreen(page, { h1, text, countdown = false, timeout = 15_000 } = {}) {
  const conditions = [];
  if (h1 !== undefined) conditions.push(`[...document.querySelectorAll('#main h1')].some((h) => (h.textContent || '').includes(${JSON.stringify(h1)}))`);
  if (text !== undefined) conditions.push(`((document.getElementById('main') || {}).innerText || '').includes(${JSON.stringify(text)})`);
  if (countdown) conditions.push(`document.querySelector('.countdown__digits') !== null`);
  if (conditions.length === 0) conditions.push(`document.querySelector('#main h1') !== null`);
  await page.waitFor(conditions.join(' && '), { timeout, description: `screen ${h1 ?? text ?? ''}` });
  await new Promise((resolveWait) => setTimeout(resolveWait, 250));
}

/** Walk real keyboard focus and record where it lands, the visible focus indicator, and its contrast. */
export async function tabWalk(page, { steps = 40, shift = false } = {}) {
  const sequence = [];
  for (let index = 0; index < steps; index += 1) {
    await page.pressTab({ shift });
    await new Promise((resolveWait) => setTimeout(resolveWait, 70));
    const step = await page.evaluate(`(() => {
      const element = document.activeElement;
      if (element === null) return null;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const describe = (target) => {
        if (target === null) return null;
        const text = (target.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 80);
        const tag = target.tagName.toLowerCase();
        const id = target.id ? '#' + target.id : '';
        const name = target.getAttribute('name');
        const type = target.getAttribute('type');
        let descriptor = tag + id;
        if (type) descriptor += '[' + type + ']';
        if (name) descriptor += '[name=' + name + ']';
        return {
          tag,
          id: target.id || null,
          type,
          name,
          text,
          classes: target.className || null,
          descriptor,
          focusKey: descriptor + '|' + text,
        };
      };
      let background = 'rgba(0, 0, 0, 0)';
      let ancestor = element;
      while (ancestor !== null) {
        const candidate = getComputedStyle(ancestor).backgroundColor;
        if (candidate !== 'rgba(0, 0, 0, 0)' && candidate !== 'transparent') {
          background = candidate;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      return {
        descriptor: describe(element),
        focusVisible: element.matches(':focus-visible'),
        outline: {
          style: style.outlineStyle,
          width: style.outlineWidth,
          color: style.outlineColor,
          offset: style.outlineOffset,
          boxShadow: style.boxShadow,
        },
        background,
        color: style.color,
        rect: { top: Math.round(rect.top), left: Math.round(rect.left), width: Math.round(rect.width), height: Math.round(rect.height) },
      };
    })()`);
    sequence.push(step);
  }
  return sequence;
}

/** Every element that holds its own text, with its computed text colour, effective background and ratio. */
export async function textContrastReport(page) {
  return page.evaluate(`(() => {
    const toRgb = (value) => {
      const match = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/.exec(value);
      if (match === null) return null;
      return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: match[4] === undefined ? 1 : Number(match[4]) };
    };
    const channel = (value) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    const luminance = (color) => 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
    const ratio = (first, second) => {
      const a = luminance(first);
      const b = luminance(second);
      const lighter = Math.max(a, b);
      const darker = Math.min(a, b);
      return (lighter + 0.05) / (darker + 0.05);
    };
    const backgroundOf = (element) => {
      let current = element;
      while (current !== null) {
        const color = toRgb(getComputedStyle(current).backgroundColor);
        if (color !== null && color.a > 0.9) return color;
        current = current.parentElement;
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    };
    const entries = [];
    for (const element of document.querySelectorAll('body *')) {
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const ownText = [...element.childNodes]
        .filter((node) => node.nodeType === 3)
        .map((node) => node.textContent.trim())
        .join(' ')
        .trim();
      if (ownText.length === 0) continue;
      const foreground = toRgb(style.color);
      const background = backgroundOf(element);
      if (foreground === null) continue;
      entries.push({
        tag: element.tagName.toLowerCase(),
        id: element.id || null,
        text: ownText.slice(0, 80),
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        color: style.color,
        background: 'rgb(' + background.r + ', ' + background.g + ', ' + background.b + ')',
        ratio: Math.round(ratio(foreground, background) * 100) / 100,
      });
    }
    const lowest = entries.slice().sort((left, right) => left.ratio - right.ratio).slice(0, 8);
    return { count: entries.length, lowest, failures: entries.filter((entry) => entry.ratio < 4.5) };
  })()`);
}

/** Control border and resting style (before focus). */
export async function controlStyleReport(page) {
  return page.evaluate(`(() => {
    const toRgb = (value) => {
      const match = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/.exec(value);
      if (match === null) return null;
      return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: match[4] === undefined ? 1 : Number(match[4]) };
    };
    const channel = (value) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    const luminance = (color) => 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
    const ratio = (first, second) => {
      const a = luminance(first);
      const b = luminance(second);
      const lighter = Math.max(a, b);
      const darker = Math.min(a, b);
      return (lighter + 0.05) / (darker + 0.05);
    };
    const backgroundOf = (element) => {
      let current = element;
      while (current !== null) {
        const color = toRgb(getComputedStyle(current).backgroundColor);
        if (color !== null && color.a > 0.9) return color;
        current = current.parentElement;
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    };
    const controls = [...document.querySelectorAll('button, input, select, textarea, a[href]')];
    return controls.map((control) => {
      const style = getComputedStyle(control);
      const border = toRgb(style.borderTopColor);
      const background = backgroundOf(control);
      const ownBackground = toRgb(style.backgroundColor);
      const borderRatio = border === null || style.borderTopWidth === '0px' ? null : Math.round(ratio(border, background) * 100) / 100;
      const textRatio = Math.round(ratio(toRgb(style.color), ownBackground !== null && ownBackground.a > 0.9 ? ownBackground : background) * 100) / 100;
      return {
        tag: control.tagName.toLowerCase(),
        text: (control.textContent || '').trim().slice(0, 50) || control.getAttribute('type'),
        borderWidth: style.borderTopWidth,
        borderColor: style.borderTopColor,
        borderContrast: borderRatio,
        textContrast: textRatio,
        height: Math.round(control.getBoundingClientRect().height),
        width: Math.round(control.getBoundingClientRect().width),
      };
    });
  })()`);
}

/** Horizontal overflow / clipping under the current viewport and text scale. */
export async function overflowReport(page) {
  return page.evaluate(`(() => {
    const visible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
    };
    const overflows = [];
    const clipped = [];
    for (const element of document.querySelectorAll('body *')) {
      if (!visible(element)) continue;
      const rect = element.getBoundingClientRect();
      if (rect.right > window.innerWidth + 2 || rect.left < -2) {
        overflows.push({
          tag: element.tagName.toLowerCase(),
          id: element.id || null,
          text: (element.textContent || '').trim().slice(0, 60),
          right: Math.round(rect.right),
          viewport: window.innerWidth,
        });
      }
      if (element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).overflowX !== 'visible') {
        clipped.push({
          tag: element.tagName.toLowerCase(),
          id: element.id || null,
          text: (element.textContent || '').trim().slice(0, 60),
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
        });
      }
    }
    return {
      viewport: {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        horizontalScroll: document.documentElement.scrollWidth > window.innerWidth + 1,
        devicePixelRatio: window.devicePixelRatio,
      },
      overflows: overflows.slice(0, 20),
      clipped: clipped.slice(0, 20),
    };
  })()`);
}

/** The parts of the accessibility tree that name, role and value checks read. */
export async function axSummary(page) {
  const nodes = await page.axTree();
  const interesting = [];
  for (const node of nodes) {
    if (node.ignored === true) continue;
    const role = node.role?.value;
    if (role === undefined) continue;
    if (!['button', 'link', 'textbox', 'radio', 'checkbox', 'combobox', 'heading', 'list', 'listitem', 'main', 'banner', 'contentinfo', 'status', 'alert', 'form', 'group', 'textbox'].includes(role)) continue;
    const name = node.name?.value ?? '';
    const properties = Object.fromEntries((node.properties ?? []).map((property) => [property.name, property.value?.value]));
    interesting.push({ role, name, properties, nodeId: node.nodeId });
  }
  return interesting;
}

/** Analyze elements that have moved outside the DOM order visually (meaningful sequence). */
export async function sequenceReport(page) {
  return page.evaluate(`(() => {
    const blocks = [...document.querySelectorAll('#main h1, #main h2, #main h3, #main section, #main form, #main p, #main ul, #main dl')]
      .filter((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && rect.height > 0;
      })
      .map((element, index) => {
        const rect = element.getBoundingClientRect();
        return {
          index,
          tag: element.tagName.toLowerCase(),
          text: (element.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 60),
          top: Math.round(rect.top),
          left: Math.round(rect.left),
        };
      });
    const inversions = [];
    for (let index = 1; index < blocks.length; index += 1) {
      const previous = blocks[index - 1];
      const current = blocks[index];
      if (current.top < previous.top - 8) inversions.push({ previous, current });
    }
    return { blocks: blocks.slice(0, 40), inversions };
  })()`);
}
