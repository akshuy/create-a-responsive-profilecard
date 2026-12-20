# Responsive Personal Profile Card

A profile card for Akshay, a Python/Django Backend Developer based in India. It is a single HTML file with the CSS and JavaScript included. It uses no frameworks, external libraries or CDN links, so it works offline.

## Features

- **Profile card:** name, role, location, bio, three technical skills, contact links and an avatar made in CSS.
- **Light/dark mode:** follows the device theme on the first visit, then remembers your choice with `localStorage`.
- **Mini API Console (demo):** simulates `GET /profile`, `GET /skills` and `GET /contact`. Each one shows a loading state, a `200 OK` status and syntax-coloured JSON that you can copy. No real network calls are made.
- **Responsive:** mobile-first layout for screens from 320px to 1440px wide.
- **Accessible:** semantic HTML, keyboard navigation, visible focus states, readable contrast in both themes and support for `prefers-reduced-motion`.

## Run it

Download or clone the repository, then open `index.html` in a browser. There is nothing to install or build.

```bash
git clone https://github.com/akshuy/create-a-responsive-profilecard.git
```

To preview the mobile layout in Chrome or Edge, press `F12`, then `Ctrl+Shift+M`, and set the width to 320px.

## Edit the details

Change the `profile` object in the `<script>` near the end of `index.html`. It fills both the card and the API console:

```js
const profile = {
  name: 'Akshay',
  role: 'Python/Django Backend Developer',
  location: 'India',
  // bio, skills and contact links follow
};
```

If the name, role or location changes, also update the `<title>` and description at the top of the file. Colours are CSS variables at the start of the `<style>` block.

## Files

| File | Purpose |
|---|---|
| `index.html` | The complete page |
| `outputs/index.html` | An identical copy of the page |

## Built with

HTML, CSS and JavaScript.
