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

The site is static, so it can be hosted almost anywhere. It is currently hosted on
Cloudflare Pages.

### Option 1: Cloudflare Pages (current setup)

**One time setup**

1. Make a free [Cloudflare](https://dash.cloudflare.com/sign-up) account, or use the
   project's account.
2. Log in from your computer:

   ```bash
   npx wrangler login
   ```

3. Create a Pages project. Pick any name, here it is `tuf-explainer`:

   ```bash
   npx wrangler pages project create tuf-explainer --production-branch=main
   ```

**Every time you want to publish changes**

```bash
npm run build
npx wrangler pages deploy dist --project-name=tuf-explainer
```

It prints the address of the new version. The project's main address, for example
`tuf-explainer.pages.dev`, updates right away.

**Using your own domain**

In the Cloudflare dashboard, open the Pages project, go to **Custom domains**, and add the
domain. Cloudflare shows the DNS record to add.

**Publishing on every push (optional)**

Instead of running the deploy command by hand, Cloudflare can publish the site on every
push to `main`. A project made with the commands above cannot be switched to this later, so
make it from the dashboard instead: go to **Workers & Pages**, choose **Create**, then
**Pages**, then **Connect to Git**, and pick this repository. Use `npm run build` as the
build command and `dist` as the output folder.

### Option 2: Any static host (GitHub Pages, Netlify, and others)

Run `npm run build` and upload the `dist/` folder. All links inside the site are relative,
so it works from the root of a domain or from a sub folder, such as a GitHub Pages project
site.

## License

[CC0 1.0](LICENSE). The logos in `public/assets/video/logos/` come from
[Simple Icons](https://simpleicons.org/) and belong to their owners.
