# Final Project: AniGraph starter code

See the [final project docs](https://www.cs.cornell.edu/courses/cs4620/2026fa/assignments/docs/category/final-project/)
for instructions.

## Running

Install [Node.js](https://nodejs.org/) (an LTS release) and [Yarn 1](https://classic.yarnpkg.com/), then in this
folder run:

```shell
yarn install
yarn start
```

`yarn start` runs the scene chosen in `src/MainApp.tsx` (the `Starter` scene at first) and reloads it when you save a
file. To browse all the example scenes instead, run `yarn start-examplegallery`.

Other commands:
- `yarn build` / `yarn build-examplegallery`: a production build in `build/` / `build-examplegallery/`. It uses
  relative URLs, so it works from any folder on a web server, but not opened straight from disk.
- `yarn test`: the Jest tests, in watch mode. For one run: `CI=true yarn test --watchAll=false`.
- `npx tsc --noEmit -p tsconfig.json`: type-check everything.
- `yarn clean`: clear the dev server's cache if it shows old code, then restart it.

To submit, run `yarn submission` and upload the zip. It packages your project, with its full git history, as
`submission.zip` in this folder. Commit your work first.

Install and change packages with `yarn` (`yarn add`, `yarn remove`), not `npm install`: `yarn.lock` pins the versions
the starter code was tested with.

## Getting updates

We push fixes and additions to the course repo during the project. Add it as a remote once, then pull from it (commit
your own work first):

```shell
git remote add upstream https://github.coecis.cornell.edu/Intro-To-Graphics-F2026/FinalProject-Intro-To-Graphics-F2026.git
git pull upstream main
```

## Contents:
- [./src](./src/README.md): Source code: the AniGraph engine (`src/anigraph/`), the example scenes
  (`src/Scenes/FinalProjectExampleScenes/`), the example gallery, and `MainApp.tsx`, which picks the scene that runs.
- [./public](./public/): Files the app loads at run time: shaders (`public/shaders/`), images, models and sounds.
  Credits for the images, models and sounds are in [./public/models/sources.md](./public/models/sources.md).
- [./tools](./tools/README.md): Command-line helpers; `tools/make-submission.mjs` is `yarn submission`.
