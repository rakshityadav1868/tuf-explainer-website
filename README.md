# Checked, Not Guessed

A small website that explains The Update Framework (TUF)
in plain language, for people who have never heard of it.

TUF is a way to keep software updates safe, even if the server that hands out the updates
gets hacked. This site shows how it works through a short storybook with a few simple
characters, and then compares TUF with other ways of securing updates.

## What is on the site

The site has three pages.

| Page | Address | What it shows |
| --- | --- | --- |
| Home | `/` | A short intro, a short film (about a minute and a half) on why TUF exists, and links to the other two pages. |
| Storybook | `/storybook/` | The main part. An 11 page story that teaches how TUF works. |
| Compare | `/compare/` | A table that compares TUF with HTTPS, GPG and Sigstore against different attacks. |

### The storybook

The story follows Joe, a developer who signs releases of his project, along with Mary, Sam
and Alice. Each page shows one situation and how TUF handles it.

| Page | Title | What it teaches |
| --- | --- | --- |
| 1 | Overview of the Storybook | The situations the book covers, with a link to each one. |
| 2 | Joe signs a release, then un-signs it | Signing a release, and taking a signature back. |
| 3 | Joe goes on vacation | Letting someone else sign for a while (delegation), without sharing a key. |
| 4 | Joe gets an intern | Letting someone sign only part of a project. |
| 5 | Someone leaves, or an account is compromised | Removing someone's key, while keeping their good work. |
| 6 | A critical project needs both Joe and Mary | Needing more than one signature, and hardware keys. |
| 7 | How the repository works | What the repository does on its own, behind the scenes. |
| 8 | Without you: is this still fresh? | The Timestamp role. |
| 9 | Without you: who is trusted at the top? | The Root role. |
| 10 | Without you: does this all belong together? | The Snapshot role. |
| 11 | Read the real thing | Links to the TUF specification and its implementations. |

Most pages end with a short example of real TUF metadata, so the reader can see what the
story looks like in an actual file.

You can link straight to a page by adding its number to the address, for example
`/storybook/#page-5`. On the Compare page you can link to a single cell, for example
`/compare/#tufOnline/repo`.

## Run it on your computer

You need [Node.js](https://nodejs.org/) version 20.19 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints, usually <http://localhost:5173>.

Other commands:

```bash
npm run build      # builds the site into the dist/ folder
npm run preview    # serves the built site, to check it before deploying
```

## How the code is laid out

Everything is plain JavaScript and CSS, built with [Vite](https://vite.dev/). There is no
framework.

| Folder or file | What is in it |
| --- | --- |
| `index.html`, `storybook/index.html`, `compare/index.html` | The three pages. |
| `src/landing.js` | The Home page. |
| `src/main.js` | The Storybook. It loads the pages and handles turning them. |
| `src/pages/` | One file per storybook page. The text of each page lives here. |
| `src/pages/index.js` | The order of the storybook pages. |
| `src/compare.js`, `src/comparison/` | The Compare page and its table data. |
| `src/video/` | The short film on the Home page. |
| `src/animation/`, `src/art/` | The drawings and animations. |
| `src/styles/` | All the CSS. |
| `public/` | Images, logos and sound used by the film. |

### Changing the text of a page

Open the page's file in `src/pages/`, for example `src/pages/page-sign.js`, and edit the
text. Each file has a `title`, a `story` (the main text), a `takeaway` (the short lesson at
the bottom) and sometimes a `real` section (the metadata example).

To add a page, make a new file in `src/pages/` and add it to the list in
`src/pages/index.js`. A page's number is its place in that list.

## Deploy

The site is published with GitHub Pages, at
<https://theupdateframework.github.io/tuf-explainer-website/>.

### How it works

Every time something is merged into `main`, GitHub builds the site and publishes it on its
own. The steps for this are in `.github/workflows/deploy.yml`. There is nothing to run by
hand.

You can see each run, and whether it worked, in the **Actions** tab of this repository. To
publish again without merging anything, open the **Deploy to GitHub Pages** workflow there
and press **Run workflow**.

### One time setup

A repository admin has to turn this on once:

1. Open the repository's **Settings**, then **Pages**.
2. Under **Source**, choose **GitHub Actions**.

### Using a custom domain

1. Point the domain to GitHub Pages. GitHub's guide shows the DNS records to add:
   <https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site>.
2. In **Settings**, then **Pages**, type the domain under **Custom domain** and save.
3. Once it works, tick **Enforce HTTPS**.

### Hosting it somewhere else

The site is static, so any host works. Run `npm run build` and upload the `dist/` folder.
All links inside the site are relative, so it works from the root of a domain or from a
sub folder.

## License

[CC0 1.0](LICENSE). The logos in `public/assets/video/logos/` come from
[Simple Icons](https://simpleicons.org/) and belong to their owners.
