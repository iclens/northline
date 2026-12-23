// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { buildSite } from "./site-build.mjs";
await buildSite(process.argv[2], process.argv[3]);
