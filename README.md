# portfolio

A data-driven CS portfolio built with plain HTML and JavaScript. It has no build step and no dependencies.
Every piece of content lives in [`data/content.json`](data/content.json). Edit that file to update the site.

## Structure

```
index.html          page skeleton (sections are filled in by JS)
css/style.css       paper-and-ink styles; colors and type scale are CSS variables at the top
js/main.js          loads content.json and renders each section
js/plot.js          the hero's simulated win-probability plot
data/content.json   ← all your content
assets/             put resume.pdf (and any images) here
```

## Updating content

Edit `data/content.json`, then commit and push. The site loads the file fresh on every visit, so changes go live as soon as they are deployed.

| Key | Fields |
| --- | --- |
| `profile` | `name`, `headline`, `tagline` (hero line after "Hi, I'm …,"), `status` (optional line above your roles, links to your email), `bio`, `location`, `email`, `resume` (path or URL), `links: [{label, url}]` |
| `intros` | `projects`, `experience`: a sentence shown above each list |
| `experience[]` | `company`, `role`, `location`, `start` (`"YYYY-MM"`), `end` (`"YYYY-MM"` or `null` for "Present"), `url`, `highlights[]`, `tech[]` |
| `projects[]` | `name`, `description`, `tech[]`, `repo`, `demo`, `featured` (shown first), `date` (`"YYYY-MM"`) |
| `skills[]` | `category`, `items[]` |
| `education[]` | `school`, `degree`, `start`, `end`, `details[]` |

- Every field is optional. A section whose array is empty is hidden, along with its nav link.
- Experience and education are sorted newest first, and current roles come first. Projects are sorted with featured ones first, then by date.
- If the JSON is invalid, the page shows an error message that names the problem.

## Run locally

Browsers block `fetch` on `file://`, so serve the folder:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy (GitHub Pages)

Repo **Settings → Pages → Deploy from branch → `main` / root**. Any static host works.
