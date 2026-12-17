# Third-party licences

The study site is built from the open-source packages below. Each one's licence requires its copyright notice and permission notice to travel with the software, so they are kept here. The site hides React Flow's on-screen attribution link, which its MIT licence allows, and this file is where the notice lives instead.

## MIT-licensed packages

| Package | Version in use | Copyright |
|---|---|---|
| `@xyflow/react` (React Flow) and `@xyflow/system` | 13.1.0 and 1.0.2 | Copyright (c) 2019-2025 webkid GmbH |
| `react` and `react-dom` | 19.3.1 | Copyright (c) Meta Platforms, Inc. and affiliates |
| `react-router` | 7.18.7 | Copyright (c) React Training LLC 2015-2019; Copyright (c) Remix Software Inc. 2020-2021; Copyright (c) Shopify Inc. 2022-2023 |
| `katex` | 0.19.1 | Copyright (c) 2013-2020 Khan Academy and other contributors |
| `three` | 0.182.0 | Copyright © 2010-2025 three.js authors |
| `konva` | 10.14.0 | Copyright (C) 2011 - 2013 by Eric Rowell (KineticJS); Copyright (C) 2014 - present by Anton Lavrenov (Konva) |
| `react-konva` | 19.3.2 | Copyright (c) 2017 Anton Lavrenov |
| `motion`, `motion-dom` and `motion-utils` | 15.0.3, 15.0.3 and 15.0.0 | Copyright (c) 2024 [Motion](https://motion.dev) B.V. |
| `framer-motion` | 15.0.3 | Copyright (c) 2018 Framer B.V. |
| `@react-three/fiber` | 9.8.2 | Copyright (c) 2019-2025 Poimandres. The npm tarball ships no LICENSE file; this line is from the LICENSE file of the upstream `pmndrs/react-three-fiber` repository at tag v9.8.2 (MIT). |
| `react-reconciler`, `scheduler` and `use-sync-external-store` | 0.34.0, 0.28.0 and 1.7.0 | Copyright (c) Meta Platforms, Inc. and affiliates |
| `its-fine` | 2.1.1 | Copyright (c) 2022-2025 Poimandres |
| `react-use-measure` | 2.1.7 | Copyright (c) 2019-2025 Poimandres |
| `zustand` | 5.1.0 | Copyright (c) 2019 Paul Henschel |
| `suspend-react` | 0.1.3 | Copyright (c) 2021 Paul Henschel |

`three` is pinned to 0.182 (`^0.182.0` in `package.json`) because 0.183 and later log a Clock deprecation warning with `@react-three/fiber` 9.8.2.

MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## ISC-licensed packages

| Package | Version in use | Copyright |
|---|---|---|
| `d3-scale` and `d3-shape`, with the `d3-*` packages they depend on | 4.0.3 and 3.2.1 | Copyright 2010-2026 Mike Bostock |

ISC License

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.

## Other packages

Smaller packages pulled in by the ones above that are not listed in the tables (for example `classcat` under React Flow) keep their own licence files inside `node_modules/<package>/`. They are MIT licensed.

The lock file also holds `buffer` (MIT), its dependency `ieee754` (BSD-3-Clause), `base64-js` (MIT), `@babel/runtime` (MIT) and the `@types/*` packages. None of them is imported by the `@react-three/fiber` ESM build or by the app, so they are not in the shipped site and are not listed here.
