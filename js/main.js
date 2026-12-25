// Renders the portfolio from data/content.json. Edit that file to update the site.

import { mountPlot } from './plot.js';

const CONTENT_URL = 'data/content.json';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GAME_SEED = 394; // a home comeback from 14 down with seven minutes left

// --- helpers ---------------------------------------------------------------

function el(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text != null && text !== '') node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null && value !== '') node.setAttribute(key, value);
  }
  return node;
}

// Links get the wavy underline unless `plain` is set.
function link(label, url, { plain = false } = {}) {
  const external = /^https?:\/\//.test(url);
  const attrs = external ? { href: url, target: '_blank', rel: 'noopener noreferrer' } : { href: url };
  if (!plain) attrs.class = 'lk';
  return el('a', label, attrs);
}

// "2025-06" -> "Jun 2025"; null/"" -> "Present"
function formatDate(value) {
  if (!value) return 'Present';
  const [year, month] = String(value).split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

function dateRange(start, end) {
  return start ? `${formatDate(start)} – ${formatDate(end)}` : '';
}

function yearRange(start, end) {
  const from = start ? String(start).slice(0, 4) : '';
  const to = end ? String(end).slice(0, 4) : 'Present';
  return from && from !== to ? `${from}–${to}` : to;
}

// Sort key: ongoing items (no end) count as newest.
function newestFirst(a, b) {
  const key = (x) => (x.end ? String(x.end) : '9999') + String(x.start || '');
  return key(b).localeCompare(key(a));
}

function list(items) {
  const ul = el('ul');
  for (const item of items) ul.append(el('li', item));
  return ul;
}

function linkRow(links) {
  if (!links.length) return null;
  const row = el('p', null, { class: 'links' });
  row.append(...links);
  return row;
}

// Fill a section's content area, or hide the section and its nav link if empty.
function fillSection(id, nodes) {
  const section = document.getElementById(id);
  const navLink = document.querySelector(`.nav a[href="#${id}"]`);
  const visible = nodes.length > 0;
  section.hidden = !visible;
  if (navLink) navLink.hidden = !visible;
  section.querySelector('.content').replaceChildren(...nodes.filter(Boolean));
}

// One expandable index row: a big title that opens to show details.
let rowCount = 0;
function indexRow({ title, category, meta, body, aside }) {
  const id = `ix-${rowCount++}`;
  const li = el('li', null, { class: 'ix' });

  const head = el('button', null, { class: 'ix-head', type: 'button', 'aria-expanded': 'false', 'aria-controls': id });
  const titleBox = el('span', null, { class: 'ix-title' });
  titleBox.append(el('span', title, { class: 'pt' }));
  if (category) titleBox.append(el('span', category, { class: 'cat' }));
  const metaBox = el('span', meta, { class: 'ix-meta' });
  metaBox.append(el('span', '+', { class: 'ix-sign', 'aria-hidden': 'true' }));
  head.append(titleBox, metaBox);

  const panel = el('div', null, { class: 'ix-body', id });
  const clip = el('div');
  const inner = el('div', null, { class: 'ix-inner' });
  const main = el('div');
  main.append(...body.filter(Boolean));
  const side = el('div', null, { class: 'ix-aside' });
  side.append(...aside.filter(Boolean));
  inner.append(main, side);
  clip.append(inner);
  panel.append(clip);
  panel.inert = true;

  head.addEventListener('click', () => {
    const open = !li.classList.contains('is-open');
    li.classList.toggle('is-open', open);
    head.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
  });

  li.append(head, panel);
  return li;
}

// --- sections --------------------------------------------------------------

function renderProfile(p = {}, experience = []) {
  document.title = p.name ? `${p.name}${p.headline ? ' — ' + p.headline : ''}` : 'Portfolio';
  document.getElementById('logo').textContent = p.name || 'Portfolio';

  // Hero headline: "Hi, I'm Jeffrey," / tagline + blinking cursor.
  const greeting = document.getElementById('greeting');
  const first = (p.name || '').split(' ')[0];
  greeting.replaceChildren();
  if (first) greeting.append(`Hi, I’m ${first},`, el('br'));
  greeting.append(p.tagline || p.headline || '');
  greeting.append(el('span', '_', { class: 'cursor', 'aria-hidden': 'true' }));

  // Hero roles: what you do now, then where you were before.
  const roles = document.getElementById('roles');
  const lines = [];
  if (p.status) {
    const line = el('span');
    line.append(p.email ? link(p.status, `mailto:${p.email}`) : p.status);
    lines.push(line);
  }
  const jobs = [...experience].sort(newestFirst);
  for (const job of jobs.filter((j) => !j.end)) {
    lines.push(el('span', [job.role, job.company].filter(Boolean).join(', ')));
  }
  const past = [...new Set(jobs.filter((j) => j.end).map((j) => j.company).filter(Boolean))];
  if (past.length) lines.push(el('span', `Previously ${past.join(', ')}`, { class: 'mu' }));
  roles.replaceChildren(...lines);

  // Footer and contact links.
  const contact = [];
  for (const l of p.links || []) if (l.url) contact.push(link(l.label || l.url, l.url));
  if (p.resume) contact.push(link('Resume', p.resume));

  const footer = document.getElementById('footer');
  const footLinks = linkRow(contact.map((a) => a.cloneNode(true)));
  footer.replaceChildren(el('span', p.name ? `© ${new Date().getFullYear()} ${p.name}` : ''), footLinks || '');

  const hello = document.getElementById('hello');
  hello.replaceChildren();
  if (p.email) {
    hello.append(el('h2', 'Say hello.'));
    const line = el('p');
    line.append(link(p.email, `mailto:${p.email}`));
    hello.append(line);
  }
}

function renderIntros(intros = {}) {
  for (const node of document.querySelectorAll('[data-intro]')) {
    node.textContent = intros[node.dataset.intro] || '';
  }
}

function renderExperience(jobs = []) {
  const nodes = [...jobs].sort(newestFirst).map((job) => indexRow({
    title: job.role || job.company,
    category: job.role ? job.company : '',
    meta: yearRange(job.start, job.end),
    body: [job.highlights?.length ? list(job.highlights) : null],
    aside: [
      el('p', [dateRange(job.start, job.end), job.location].filter(Boolean).join(', ')),
      job.tech?.length ? el('p', job.tech.join(', ')) : null,
      job.url ? linkRow([link('Website', job.url)]) : null,
    ],
  }));
  fillSection('experience', nodes);
}

function renderProjects(projects = []) {
  const sorted = [...projects].sort((a, b) =>
    (Number(!!b.featured) - Number(!!a.featured)) || String(b.date || '').localeCompare(String(a.date || '')));
  const nodes = sorted.map((proj) => {
    const links = [];
    if (proj.repo) links.push(link('Source', proj.repo));
    if (proj.demo) links.push(link('Live demo', proj.demo));
    return indexRow({
      title: proj.name,
      meta: proj.date ? formatDate(proj.date) : '',
      body: [proj.description ? el('p', proj.description) : null],
      aside: [proj.tech?.length ? el('p', proj.tech.join(', ')) : null, linkRow(links)],
    });
  });
  fillSection('projects', nodes);
}

function renderAbout(profile = {}, schools = [], skills = []) {
  const cv = el('div', null, { class: 'cv' });

  const edu = [...schools].sort(newestFirst);
  if (edu.length) {
    const block = el('div');
    block.append(el('h3', 'Education'));
    for (const s of edu) {
      const row = el('p', null, { class: 'leader' });
      row.append(el('span', s.degree || s.school), el('span', yearRange(s.start, s.end)));
      block.append(row);
      if (s.degree && s.school) block.append(el('p', s.school, { class: 'mu' }));
      for (const d of s.details || []) block.append(el('p', d, { class: 'mu' }));
    }
    cv.append(block);
  }

  const groups = skills.filter((g) => g.items?.length);
  if (groups.length) {
    const block = el('div');
    block.append(el('h3', 'Skills'));
    for (const g of groups) {
      const item = el('div', null, { class: 'skill' });
      if (g.category) item.append(el('p', g.category, { class: 'mu' }));
      item.append(el('p', g.items.join(', ')));
      block.append(item);
    }
    cv.append(block);
  }

  const nodes = [];
  if (profile.bio) nodes.push(el('p', profile.bio, { class: 'bio' }));
  if (cv.childElementCount) nodes.push(cv);
  fillSection('about', nodes);
}

// --- hero plot and theme -----------------------------------------------------

function startPlot() {
  const readout = document.getElementById('readout');
  mountPlot(document.getElementById('plot'), {
    seed: GAME_SEED,
    onMoment(pt, time) {
      readout.textContent = `${time.padEnd(7)}  home ${pt.home}, away ${pt.away}  home win ${String(Math.round(pt.p * 100)).padStart(2)}%`;
    },
  });
}

function setupTheme() {
  const button = document.getElementById('theme');
  const sync = () => {
    const dark = document.documentElement.classList.contains('dark');
    button.textContent = dark ? 'Light' : 'Dark';
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  };
  button.addEventListener('click', () => {
    const dark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
    sync();
  });
  sync();
}

// --- boot ------------------------------------------------------------------

async function main() {
  setupTheme();
  startPlot();
  try {
    const res = await fetch(CONTENT_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderProfile(data.profile, data.experience);
    renderIntros(data.intros);
    renderProjects(data.projects);
    renderExperience(data.experience);
    renderAbout(data.profile, data.education, data.skills);
  } catch (err) {
    const box = document.getElementById('error');
    box.textContent = `Could not load ${CONTENT_URL}: ${err.message}`;
    box.hidden = false;
    console.error(err);
  }
}

main();
