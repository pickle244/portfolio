// Renders the portfolio from data/content.json. Edit that file to update the site.

const CONTENT_URL = 'data/content.json';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// --- helpers ---------------------------------------------------------------

function el(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text != null && text !== '') node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null && value !== '') node.setAttribute(key, value);
  }
  return node;
}

function link(label, url) {
  const external = /^https?:\/\//.test(url);
  return el('a', label, external ? { href: url, target: '_blank', rel: 'noopener noreferrer' } : { href: url });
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

function techLine(tech) {
  return tech?.length ? el('p', `Tech: ${tech.join(', ')}`) : null;
}

// Fill a section's content area, or hide the section and its nav link if empty.
function fillSection(id, nodes) {
  const section = document.getElementById(id);
  const navItem = document.querySelector(`nav a[href="#${id}"]`)?.parentElement;
  const visible = nodes.length > 0;
  section.hidden = !visible;
  if (navItem) navItem.hidden = !visible;
  section.querySelector('.content').replaceChildren(...nodes.filter(Boolean));
}

// --- sections --------------------------------------------------------------

function renderProfile(p = {}) {
  document.title = p.name ? `${p.name}${p.headline ? ' — ' + p.headline : ''}` : 'Portfolio';
  document.getElementById('name').textContent = p.name || '';
  document.getElementById('headline').textContent = [p.headline, p.location].filter(Boolean).join(' · ');

  const contact = document.getElementById('contact');
  const items = [];
  if (p.email) items.push(link(p.email, `mailto:${p.email}`));
  for (const l of p.links || []) if (l.url) items.push(link(l.label || l.url, l.url));
  if (p.resume) items.push(link('Resume (PDF)', p.resume));
  contact.replaceChildren(...items.map((a) => { const li = el('li'); li.append(a); return li; }));

  fillSection('about', p.bio ? [el('p', p.bio)] : []);
  document.getElementById('footer').textContent = p.name ? `© ${new Date().getFullYear()} ${p.name}` : '';
}

function renderExperience(jobs = []) {
  const nodes = [...jobs].sort(newestFirst).map((job) => {
    const article = el('article');
    const heading = el('h3');
    heading.append(`${job.role || ''}${job.role && job.company ? ' — ' : ''}`);
    heading.append(job.url ? link(job.company, job.url) : job.company || '');
    article.append(heading);
    article.append(el('p', [dateRange(job.start, job.end), job.location].filter(Boolean).join(' · ')));
    if (job.highlights?.length) article.append(list(job.highlights));
    const tech = techLine(job.tech);
    if (tech) article.append(tech);
    return article;
  });
  fillSection('experience', nodes);
}

function renderProjects(projects = []) {
  const sorted = [...projects].sort((a, b) =>
    (Number(!!b.featured) - Number(!!a.featured)) || String(b.date || '').localeCompare(String(a.date || '')));
  const nodes = sorted.map((proj) => {
    const article = el('article');
    article.append(el('h3', proj.name));
    if (proj.date) article.append(el('p', formatDate(proj.date)));
    if (proj.description) article.append(el('p', proj.description));
    const tech = techLine(proj.tech);
    if (tech) article.append(tech);
    const links = [];
    if (proj.repo) links.push(link('Source', proj.repo));
    if (proj.demo) links.push(link('Live demo', proj.demo));
    if (links.length) {
      const p = el('p');
      links.forEach((a, i) => { if (i) p.append(' | '); p.append(a); });
      article.append(p);
    }
    return article;
  });
  fillSection('projects', nodes);
}

function renderSkills(groups = []) {
  const nodes = groups.filter((g) => g.items?.length).map((g) => {
    const p = el('p');
    if (g.category) p.append(el('strong', `${g.category}: `));
    p.append(g.items.join(', '));
    return p;
  });
  fillSection('skills', nodes);
}

function renderEducation(schools = []) {
  const nodes = [...schools].sort(newestFirst).map((s) => {
    const article = el('article');
    article.append(el('h3', [s.degree, s.school].filter(Boolean).join(' — ')));
    const range = dateRange(s.start, s.end);
    if (range) article.append(el('p', range));
    if (s.details?.length) article.append(list(s.details));
    return article;
  });
  fillSection('education', nodes);
}

// --- boot ------------------------------------------------------------------

async function main() {
  try {
    const res = await fetch(CONTENT_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderProfile(data.profile);
    renderExperience(data.experience);
    renderProjects(data.projects);
    renderSkills(data.skills);
    renderEducation(data.education);
  } catch (err) {
    document.getElementById('name').textContent = 'Portfolio';
    const box = document.getElementById('error');
    box.textContent = `Could not load ${CONTENT_URL}: ${err.message}`;
    box.hidden = false;
    console.error(err);
  }
}

main();
