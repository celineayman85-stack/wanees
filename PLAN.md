# WANEES website plan

**One goal for the whole site:** get a visitor to book a demo. Every page ends with the same button, "Book a demo".

**Who it is for:** parents first, then therapists and autism centres, then professors, examiners and sponsors.

## Pages

| Page | What it must achieve | Main sections | Main button |
|---|---|---|---|
| Home (built) | Make a visitor understand WANEES in 5 seconds and want to meet it | See below | Book a demo |
| The robot | Show the design is real and thought through | 3D view, parts, materials, CAD drawings, build photos | Book a demo |
| How it works | Convince examiners of the engineering | Face reading, Egyptian Arabic speech, fusion, reply, test results, limits | Read the report |
| For families | Answer a parent's worries | A day with WANEES, what your child sees, what you see, questions | Book a demo |
| For specialists | Get centres to try it | How it supports a plan, session notes, what it does not do, evidence | Arrange a visit |
| Team and journey | Show credibility | Members and roles, supervisors, timeline, posters and talks | Contact the team |
| Privacy | Earn trust | What is processed where, what is stored, consent, deletion | Ask a question |
| Book a demo | Convert | Short form, where and when, what happens next | Book a demo |

Build order after Home: Book a demo and Privacy, then How it works, then the rest.

## Homepage sections

| Section | Job | What people can do |
|---|---|---|
| Hero | One strong line, one button | Tap, drag and play with the robot |
| Autism in numbers | The facts: world, Egypt, USA | Spin the globe, switch place |
| Meet WANEES | It listens, sees, understands, answers | Scroll through the four steps |
| Take WANEES apart | The hardware | Spin each part |
| Watch it think | Full analysis: voice, face, body | Pick a feeling, tap an icon, or guess the feeling |
| Intelligence, with heart | Five kinds of AI | Explore the brain |
| Parents see the whole story | The dashboard | Tap a day, flip a switch |
| The road to innovation | What AI could do for people | Drive the road by scrolling |
| Built to be trusted | Privacy, research, team, answers | Open questions |
| Come and say hello | Book a demo | Send the form |

## Putting it online

Follow the "WANEES launch guide" document. In short: put this folder on GitHub, import it into Netlify, set the environment variables, deploy. The build command is `node build.mjs` and the folder to publish is `dist`.

### Or free on GitHub Pages

1. Make a new public repository on GitHub and upload everything in this folder, including the hidden `.github` folder.
2. In the repository: Settings, Pages, Source: choose "GitHub Actions".
3. Open the Actions tab and run "Website" once. After that it updates by itself on every change to `main`.
4. For the booking form, make a free form at formspree.io, then add its address as a variable called `FORM_ENDPOINT` (Settings, Secrets and variables, Actions, Variables).

If `.github` did not upload, choose "Deploy from a branch", `main`, `/ (root)` instead. Everything on the page still works, but there is no separate Arabic address, sitemap or form.

## Two languages

The page is written once in English in `index.html`. Every Arabic line is in `js/ar.js`, English on the left and Arabic on the right. The build makes `/ar` from the two, and warns you about any line that has no Arabic yet.

To see it on your laptop, run `python -m http.server` in this folder and open http://localhost:8000.

## Improving bookings

- Count two things: clicks on "Book a demo" and forms sent. Clicks but few forms means the form needs work.
- Test one change at a time. Start with the hero headline, for example "A patient friend for kids with autism" against "A robot friend who speaks your child's language".
- The strongest thing to add next is a 20 second video of the real robot talking with someone.

## Files

- `index.html` words and structure, `privacy.html`, `404.html`
- `css/style.css` look and layout, colours at the top
- `js/main.js` scrolling, feelings, guide, form
- `js/worlds.js` the globe, brain, sensing effects and road, `js/land.js` the map of the world
- `js/robot.js` the robot, `js/scene.js` lights, camera and movement, `js/robot-shade.js` its soft shading
- `js/lang.js` the translate button, `js/ar.js` all the Arabic
- `js/consent.js` Google Analytics and Meta Pixel, only after a yes
- `js/config.js` filled in by the build, leave it alone
- `build.mjs` makes `dist/`, `sitemap.xml` and `robots.txt`
- `netlify.toml`, `vercel.json` build settings and security headers
- Fonts: Instrument Sans and IBM Plex Sans Arabic (both OFL). 3D: three.js 0.170 (MIT)
