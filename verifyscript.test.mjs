// Contracts of functions that `vsc check` cannot prove, checked with generated inputs from VerifyScript.
import test from 'node:test';
import assert from 'node:assert/strict';
import { findCounterexample } from '@verifyscript/core';

const shared = new URL(process.env.ARCHIFY_SHARED ?? './archify/renderers/shared/', import.meta.url);
const load = (file) => import(new URL(file, shared).href);
const geometry = await load('geometry.mjs');
const wrapped = await load('wrapped-lines.mjs');
const textFit = await load('text-fit.mjs');
const bake = await load('svg-bake.mjs');
const tags = await load('svg-tags.mjs');
const portable = await load('portable-path.mjs');
const sidecar = await load('sidecar-path.mjs');
const remote = await load('repository-location.mjs');
const brands = await load('brand-marks-lookup.mjs');
const evidence = await load('repository-evidence.mjs');
const connector = await load('connector-style.mjs');
const readability = await load('desktop-readability.mjs');
const quality = await load('route-quality.mjs');
const grid = await load('spatial-grid.mjs');
const crossings = await load('route-crossings.mjs');
const arrowhead = await load('arrowhead.mjs');
const repair = await load('reference-repair.mjs');
const stacks = await load('stacked-routes.mjs');
const labelling = await load('automatic-labels.mjs');
const paths = await load('svg-path-analysis.mjs');
const engineering = await load('engineering-profiles.mjs');
const legends = await load('legend.mjs');
const { textUnits } = await load('utils.mjs');

const holds = (name, generate, property, options = {}) => test(name, () => {
  const failure = findCounterexample(generate, property, { numRuns: 2000, ...options });
  assert.equal(failure, undefined, failure && `${JSON.stringify(failure.input)} (seed ${failure.seed}, trial ${failure.trial})`);
});
const pick = (integer, values) => values[integer(0, values.length - 1)];
const list = (integer, low, high, make) => Array.from({ length: integer(low, high) }, () => make(integer));
const words = ['a', 'Api', 'gateway', 'read/write', './file', 'x-1', ' ', ' ', '  ', '-', '数据', '注入提示词', '。', '（', '3', 'getUserById', 'v2.0', '🚀', 'é'];
const text = (integer, low = 0, high = 14) => list(integer, low, high, (i) => pick(i, words)).join('');
const half = (integer, low, high) => integer(low * 2, high * 2) / 2;
const rect = (integer, extra = {}) => ({ x: half(integer, 0, 300), y: half(integer, 0, 300), width: half(integer, 1, 120), height: half(integer, 1, 80), ...extra });
const point = (integer) => [half(integer, 0, 300), half(integer, 0, 300)];
const segment = (integer) => ({ start: point(integer), end: point(integer) });
const near = (a, b, tolerance = 1e-6) => Math.abs(a - b) <= tolerance;

// Text wrapping keeps every character.
holds('stationLines keeps the text in at most four lines', (i) => ({ value: text(i), units: i(1, 30) }),
  ({ value, units }) => { const lines = wrapped.stationLines(value, units); return lines.join('') === value && lines.length <= 4; }, { numRuns: 400 });
holds('balancedLines keeps the text', (i) => ({ value: text(i), width: i(20, 300) }),
  ({ value, width }) => wrapped.balancedLines(value, width, 12).join('') === value, { numRuns: 400 });
holds('identifierLines keeps the text in the available rows', (i) => ({ value: text(i), units: i(1, 30), rows: i(1, 4) }),
  ({ value, units, rows }) => {
    const lines = wrapped.identifierLines(value, units, rows);
    return lines.join('') === value && lines.length <= rows && (lines.length <= 1 || lines.every((line) => textUnits(line) <= Math.max(units, 2)));
  }, { numRuns: 400 });

// Text sizes stay in the authored range and fit.
holds('fittedNodeFontSize is the largest legible size that fits', (i) => ({ value: text(i), width: i(1, 400), minimum: i(5, 9), more: i(0, 6) }),
  ({ value, width, minimum, more }) => {
    const size = textFit.fittedNodeFontSize(value, width, minimum + more, minimum);
    return minimum <= size && size <= minimum + more
      && (size === minimum || textFit.minimumNodeTextWidth(value, size) <= textFit.availableNodeTextWidth(width) + 1e-9);
  });
holds('fitCardText stays inside the limit', (i) => ({ value: text(i), limit: i(1, 300), minimum: i(5, 9), more: i(0, 6) }),
  ({ value, limit, minimum, more }) => {
    const fit = textFit.fitCardText(value, limit, minimum + more, minimum);
    return fit.text === value && fit.advance <= limit && minimum <= fit.font && fit.font <= minimum + more
      && (fit.length !== null || textFit.cardTextWidth(value, fit.font) <= limit + 1e-9);
  });
holds('cardLineLayout gives one baseline per line', (i) => ({ height: i(10, 200), sublabel: pick(i, ['', 'x']), tag: pick(i, ['', 'y']) }),
  ({ height, sublabel, tag }) => {
    const { lines, baselines } = textFit.cardLineLayout(height, sublabel, tag);
    return baselines.length === lines && baselines.every((y, n) => n === 0 || y > baselines[n - 1]) && baselines.every((y) => 0 < y && y < height + 4);
  });

// Colors and CSS values.
const hex = (value) => value.toString(16).padStart(2, '0');
const channel = (i) => i(0, 255);
holds('parseColor reads hex and rgb spellings alike', (i) => ({ r: channel(i), g: channel(i), b: channel(i) }),
  ({ r, g, b }) => [`#${hex(r)}${hex(g)}${hex(b)}`, `rgb(${r}, ${g}, ${b})`, `RGB(${r} ${g} ${b})`, `rgba(${r},${g},${b},1)`]
    .every((value) => JSON.stringify(bake.parseColor(value)) === JSON.stringify([r, g, b, 1])));
holds('compileColorMix stays between the two colors', (i) => ({ a: [channel(i), channel(i), channel(i)], b: [channel(i), channel(i), channel(i)], percent: i(0, 100) }),
  ({ a, b, percent }) => {
    const mixed = bake.parseColor(bake.compileColorMix(`color-mix(in srgb, rgb(${a.join(',')}) ${percent}%, rgb(${b.join(',')}))`));
    return mixed !== null && mixed[3] === 1 && a.every((value, n) => near(mixed[n], (value * percent + b[n] * (100 - percent)) / 100, 0.51));
  });
holds('substituteVariables leaves no known variable', (i) => ({ parts: list(i, 1, 4, (n) => pick(n, ['1px', 'var(--a)', 'var(--b, 3px)', 'var(--c, var(--a))', 'calc(1px + var(--a))'])) }),
  ({ parts }) => bake.substituteVariables(parts.join(' '), (name) => (name === '--a' ? '2px' : null))
    === parts.join(' ').replaceAll('var(--c, var(--a))', '2px').replaceAll('var(--b, 3px)', '3px').replaceAll('var(--a)', '2px'));

// Tags: the end of a tag and its self-closing flag agree.
const attribute = (i) => pick(i, [' a="x"', ' b=\'/>\'', ' c="/>"', ' d', ' e=f/', ' g = ">"', ' h=it\'s', ' /']);
holds('endOfTag and isSelfClosingTag agree on quoted text', (i) => ({ name: pick(i, ['svg', 'g', 'path']), attributes: list(i, 0, 3, attribute), close: pick(i, ['>', '/>', ' />']) }),
  ({ name, attributes, close }) => {
    const tag = `<${name}${attributes.join('')}${close}`;
    const unquoted = attributes.length > 0 && /=(?:f\/|it's)$/.test(attributes.at(-1)) && close === '/>';
    return tags.endOfTag(`${tag} "tail"`, 0) === tag.length - 1
      && tags.isSelfClosingTag(tag) === (!unquoted && (close !== '>' || attributes.at(-1) === ' /'));
  });
holds('parseSvgLength converts absolute units', (i) => ({ value: i(-500, 500), unit: pick(i, [['px', 1], ['', 1], ['in', 96], ['PT', 96 / 72], ['pc', 16], ['mm', 96 / 25.4]]) }),
  ({ value, unit }) => near(tags.parseSvgLength(` ${value}${unit[0]} `), value * unit[1]));

// Paths.
const device = ['con', 'NUL', 'aux', 'com1', 'LPT9', 'prn'];
// Limit: the profile `output` accepts a device name with a space in front of the extension, such as `con .html`.
holds('validatePortablePath rejects device names', (i) => ({ value: `${pick(i, ['', 'out/'])}${pick(i, device)}${pick(i, ['', '.html', '.tar.gz'])}` }),
  ({ value }) => { try { portable.validatePortablePath(value, { profile: 'output' }); return false; } catch (error) { return error.reason === 'windows-reserved-name'; } });
holds('boundedSidecarStem fits every suffix', (i) => ({ stem: pick(i, ['a', 'é', '数', '🚀']).repeat(i(1, 300)), suffixes: list(i, 1, 3, (n) => pick(n, ['.html', '.receipt.json', '.x'])) }),
  ({ stem, suffixes }) => !sidecar.sidecarStemNeedsBounding(sidecar.boundedSidecarStem(stem, suffixes), suffixes), { numRuns: 500 });

// Repository addresses keep their identity.
const host = (i) => pick(i, ['github.com', 'gitlab.com', 'gitee.com', 'example.org']);
holds('parseRepositoryRemote accepts its own address again', (i) => ({ host: host(i), path: `${pick(i, ['Team', 'a.b', 'x_y'])}/${pick(i, ['Repo', 'repo.js', 'c%20d'])}`, form: pick(i, ['https', 'ssh', 'scp']), git: pick(i, ['', '.git', '/']) }),
  ({ host: name, path, form, git }) => {
    const value = form === 'https' ? `https://${name}/${path}${git}` : form === 'ssh' ? `ssh://git@${name}/${path}${git}` : `git@${name}:${path}${git === '/' ? '' : git}`;
    const parsed = remote.parseRepositoryRemote(value);
    if (parsed === null) return path.includes('%');
    return remote.parseRepositoryRemote(parsed.url)?.identity === parsed.identity;
  });
holds('known forges map https and ssh to one identity', (i) => ({ host: pick(i, ['github.com', 'gitlab.com', 'gitee.com']), path: `${pick(i, ['Team', 'a.b'])}/${pick(i, ['Repo', 'repo.js'])}` }),
  ({ host: name, path }) => new Set([`https://${name}/${path}.git`, `ssh://git@${name}/${path}`, `git@${name}:${path}.git`, `https://${name}/${path}/`]
    .map((value) => remote.parseRepositoryRemote(value).identity)).size === 1);
holds('normalizeBrandSourceUrl is stable and drops credentials', (i) => ({ value: `${pick(i, ['https', 'http'])}://${pick(i, ['', 'u@', 'u:p@'])}a.com/${pick(i, ['', 'x', 'x/y'])}${pick(i, ['', '?q=1'])}${pick(i, ['', '#h'])}` }),
  ({ value }) => { const url = brands.normalizeBrandSourceUrl(value); return !/[@?#]/.test(url) && brands.normalizeBrandSourceUrl(url) === url; });

// Comments in cited source.
const source = (i) => pick(i, [['// note', true], ['', true], ['  ', true], ['/* a */', true], ['x = 1; // y', false], ['call("// no")', false], ["s = '/* no */'", false], ['/* a */ f()', false], ['r = /\\/\\//', false]]);
holds('isCommentOrBlankRange classifies single lines', (i) => ({ lines: list(i, 1, 6, source) }),
  ({ lines }) => lines.at(-1)[0] === '' || lines.every(([, comment], n) => evidence.isCommentOrBlankRange('a.js', lines.map(([line]) => line).join('\n'), n + 1) === comment));

// Route geometry.
holds('normalizeRoutePoints keeps the ends and is stable', (i) => ({ points: list(i, 2, 8, (n) => [n(0, 5) * 10, n(0, 5) * 10]) }),
  ({ points }) => {
    const route = geometry.normalizeRoutePoints(points);
    return JSON.stringify(geometry.normalizeRoutePoints(route)) === JSON.stringify(route)
      && String(route[0]) === String(points[0]) && String(route.at(-1)) === String(points.at(-1));
  });
holds('segmentRectClearance is zero exactly for a touching segment', (i) => ({ line: segment(i), box: rect(i) }),
  ({ line, box }) => {
    const distance = geometry.segmentRectClearance(line, box);
    return distance >= 0 && (distance === 0) === geometry.segmentIntersectsRect(line, box)
      && near(geometry.segmentRectClearanceWithin(line, box, 1e9), distance);
  });
holds('segmentRectIntersectionLength is part of the segment', (i) => ({ line: segment(i), box: rect(i) }),
  ({ line, box }) => {
    const inside = geometry.segmentRectIntersectionLength(line, box);
    const length = Math.hypot(line.end[0] - line.start[0], line.end[1] - line.start[1]);
    return 0 <= inside && inside <= length + 1e-9 && (inside < 1e-3 || geometry.segmentIntersectsRect(line, box));
  });
holds('labelPoint is the middle of a horizontal line, ten pixels up', (i) => ({ start: point(i), end: point(i) }),
  ({ start, end }) => { const [x, y] = geometry.labelPoint({}, [start, [end[0], start[1]]]); return x === (start[0] + end[0]) / 2 && y === start[1] - 10; });
holds('componentSeparationOptions clears the gap', (i) => ({ a: rect(i, { id: 'a' }), b: rect(i, { id: 'b' }), gap: i(0, 20) }),
  ({ a, b, gap }) => geometry.componentSeparationOptions(a, b, gap)
    .every(({ pos: [x, y] }, n) => (n === 0 ? x >= a.x + a.width + gap : y >= a.y + a.height + gap)));
holds('measureLabelObstacleFix offers places that are free and on the canvas', (i) => ({ box: rect(i, { id: 'n' }), others: list(i, 0, 3, (n) => rect(n)), dx: half(i, -20, 20), dy: half(i, -10, 10), width: i(20, 90), height: pick(i, [14, 27]), strict: i(0, 1) === 1 }),
  ({ box, others, dx, dy, width, height, strict }) => {
    const lx = box.x + box.width / 2 + dx; const ly = box.y + box.height / 2 + dy;
    const label = { x: lx - width / 2, y: ly - 10, width, height, relation: { labelDx: dx, labelDy: dy } };
    const { placements } = geometry.measureLabelObstacleFix(label, lx, ly, box, 'component', [420, 420], [box, ...others], { strictObstacles: strict });
    return placements.every(([x, y]) => {
      const moved = { x: x - width / 2, y: y - 10, width, height };
      return moved.x >= -1e-9 && moved.y >= -1e-9 && moved.x + width <= 420 + 1e-9 && moved.y + height <= 420 + 1e-9
        && [box, ...others].every((other) => !geometry.rectsOverlap(moved, other, strict ? 0 : -2));
    });
  });
holds('measureLabelObstacleFix offers relative edits that are free and on the canvas', (i) => ({ box: rect(i, { id: 'n' }), dx: half(i, -20, 20), dy: half(i, -10, 10), width: i(20, 90), height: pick(i, [14, 27]) }),
  ({ box, dx, dy, width, height }) => {
    const lx = box.x + box.width / 2 + dx; const ly = box.y + box.height / 2 + dy;
    const label = { x: lx - width / 2, y: ly - 10, width, height, relation: { labelDx: dx, labelDy: dy } };
    let good = true;
    geometry.measureLabelObstacleFix(label, lx, ly, box, 'component', [420, 420], [box], { repairFits: (edit) => {
      if (edit.labelAt) return true;
      const moved = { x: lx - dx + (edit.labelDx ?? dx) - width / 2, y: ly - dy + edit.labelDy - 10, width, height };
      good &&= moved.x >= -1e-9 && moved.y >= -1e-9 && moved.x + width <= 420 + 1e-9 && moved.y + height <= 420 + 1e-9 && !geometry.rectsOverlap(moved, box, -2);
      return true;
    } });
    return good;
  });
holds('rounded corners of one segment do not meet', (i) => ({ points: list(i, 3, 7, point), radius: i(1, 30) }),
  ({ points, radius }) => {
    const radii = connector.connectorCornerRadius(points, radius);
    return radii.length === points.length - 2 && radii.every((r, n) => {
      const length = Math.hypot(points[n + 1][0] - points[n][0], points[n + 1][1] - points[n][1]);
      return 0 <= r && r <= radius && r + (radii[n - 1] ?? 0) <= length + 1e-9;
    });
  });
holds('roundedPathSegments is one connected line between the ends', (i) => ({ points: list(i, 2, 7, point), radius: i(0, 30) }),
  ({ points, radius }) => {
    const parts = geometry.roundedPathSegments(points, radius);
    return String(parts[0].start) === String(points[0]) && String(parts.at(-1).end) === String(points.at(-1))
      && parts.every((part, n) => n === 0 || part.start === parts[n - 1].end);
  });
holds('automaticPortSpread keeps ports apart on the side of the box', (i) => ({ sizes: list(i, 2, 5, (n) => n(20, 120)), height: i(20, 200) }),
  ({ sizes, height }) => {
    const box = (id, x, y, width, tall) => ({ id, x, y, width, height: tall, cx: x + width / 2, cy: y + tall / 2 });
    const boxes = new Map([['hub', box('hub', 0, 0, 80, height)], ...sizes.map((size, n) => [`n${n}`, box(`n${n}`, 400, n * 150, 80, size)])]);
    const relations = sizes.map((_, n) => ({ from: 'hub', to: `n${n}` }));
    const spread = geometry.automaticPortSpread(relations, boxes);
    const ports = relations.map((relation) => spread.get(relation)?.from).filter(Boolean);
    return ports.every(([x, y]) => 0 <= x && x <= 80 && 0 <= y && y <= height) && new Set(ports.map(String)).size === ports.length;
  });
holds('shortestOrthogonalGridRoute is orthogonal and clears the boxes', (i) => ({ a: rect(i, { id: 'a' }), b: rect(i, { id: 'b' }), others: list(i, 0, 3, (n) => rect(n, { id: 'o' })), from: pick(i, ['left', 'right', 'top', 'bottom']), to: pick(i, ['left', 'right', 'top', 'bottom']) }),
  ({ a, b, others, from, to }) => {
    const port = (box, side) => geometry.anchor({ ...box, cx: box.x + box.width / 2, cy: box.y + box.height / 2 }, side);
    const start = port(a, from); const end = port(b, to);
    const covered = (at) => others.some((box) => geometry.segmentIntersectsRect({ start: at, end: at }, box, 6));
    if (covered(start) || covered(end)) return true;
    const found = quality.shortestOrthogonalGridRoute({ start, end, points: [start, end], obstacles: others, fromSide: from, toSide: to, clearance: 2, maximumObstacleCount: 80 });
    const points = Array.isArray(found) ? found : found?.points;
    if (!points) return true;
    const parts = geometry.polylineSegments(points);
    return String(points[0]) === String(start) && String(points.at(-1)) === String(end)
      && parts.every((part) => part.start[0] === part.end[0] || part.start[1] === part.end[1])
      && others.every((box) => parts.every((part) => !geometry.segmentIntersectsRect(part, box)));
  }, { numRuns: 300 });
holds('the spatial grid finds every box that overlaps', (i) => ({ boxes: list(i, 0, 12, rect), ask: rect(i), cell: i(5, 150) }),
  ({ boxes, ask, cell }) => {
    const index = grid.createSpatialGrid(cell);
    const bounds = (box) => ({ minX: box.x, maxX: box.x + box.width, minY: box.y, maxY: box.y + box.height });
    boxes.forEach((box) => index.insert(bounds(box), box));
    const found = new Set(index.query(bounds(ask)));
    return boxes.every((box) => found.has(box) || !geometry.rectsOverlap(box, ask));
  });

// Readability: the reader width that the budget asks for reaches the requested text size, except for rounding errors.
holds('declaredWideReadabilityBudget comes within 1e-9 px of the requested size without a cap', (i) => ({ font: half(i, 8, 16), requested: pick(i, [6, 7.5, 8.5, 10]), width: i(960, 1600) }),
  ({ font, requested, width }) => {
    const budget = readability.declaredWideReadabilityBudget({ viewBoxWidth: width, viewBoxHeight: Math.floor(width / 2), minimumSourceTextPx: font, requestedMinimumTextPx: requested });
    return budget.limit !== 'source-size' || requested > font || budget.projectedMinimumTextPx >= requested - 1e-9;
  });
holds('minimumReadableSourceTextPx comes within 1e-9 px of a readable size', (i) => ({ width: i(300, 2400) }),
  ({ width }) => readability.projectedNodeTextPx(readability.minimumReadableSourceTextPx(width), width) >= readability.MIN_PROJECTED_NODE_TEXT_PX - 1e-9);

// JSON pointer edits.
holds('applyRepairChanges follows JSON pointer escapes', (i) => ({ key: pick(i, ['a', 'a/b', 'a~b', '~1', 'm~0n']), value: i(0, 9) }),
  ({ key, value }) => {
    const target = { meta: { [key]: -1 } };
    repair.applyRepairChanges(target, [{ op: 'replace', path: `/meta/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`, value }]);
    return target.meta[key] === value && Object.keys(target.meta).length === 1;
  });
holds('oneEditAway finds one edit in both directions', (i) => ({ word: list(i, 1, 6, (n) => pick(n, ['a', 'b', 'c'])).join(''), at: i(0, 5), kind: i(0, 2) }),
  ({ word, at, kind }) => {
    const index = at % word.length;
    const other = kind === 0 ? word.slice(0, index) + word.slice(index + 1) : kind === 1 ? `${word.slice(0, index)}z${word.slice(index)}` : `${word.slice(0, index)}z${word.slice(index + 1)}`;
    return repair.oneEditAway(word, other) && repair.oneEditAway(other, word) && !repair.oneEditAway(word, word);
  });


// Curves: exact clearances and crossings against points on the drawn path.
const bend = (i) => ({ start: point(i), end: point(i), ...(i(0, 1) ? { control: point(i) } : {}) });
const onPath = ({ start, control, end }, t) => [0, 1].map((axis) => control
  ? (1 - t) ** 2 * start[axis] + 2 * t * (1 - t) * control[axis] + t * t * end[axis]
  : start[axis] + (end[axis] - start[axis]) * t);
const steps = Array.from({ length: 401 }, (_, index) => index / 400);
holds('drawnPathRectClearance is the distance of the nearest point', (i) => ({ command: bend(i), box: rect(i) }),
  ({ command, box }) => {
    const exact = crossings.drawnPathRectClearance(crossings.prepareCrossingPath([command]), box);
    const sampled = Math.min(...steps.map((t) => geometry.pointRectDistance?.(onPath(command, t), box)
      ?? Math.hypot(Math.max(0, box.x - onPath(command, t)[0], onPath(command, t)[0] - box.x - box.width), Math.max(0, box.y - onPath(command, t)[1], onPath(command, t)[1] - box.y - box.height))));
    const same = command.start[0] === command.end[0] && command.start[1] === command.end[1];
    return same || (exact <= sampled + 1e-6 && sampled <= exact + 3);
  }, { numRuns: 1000 });
holds('visibleCrossings does not depend on the order of the paths', (i) => ({ a: bend(i), b: bend(i) }),
  ({ a, b }) => {
    const [left, right] = [a, b].map((command) => crossings.prepareCrossingPath([command]));
    return crossings.visibleCrossings(left, right).length === crossings.visibleCrossings(right, left).length;
  });
holds('visibleCrossings of straight lines agrees with segmentsIntersect', (i) => ({ a: segment(i), b: segment(i) }),
  ({ a, b }) => {
    const hits = crossings.visibleCrossings(crossings.prepareCrossingPath([a]), crossings.prepareCrossingPath([b]));
    const proper = geometry.properSegmentIntersection(a.start, a.end, b.start, b.end);
    return !proper || (hits.length === 1 && near(hits[0].point[0], proper[0], 1e-3) && near(hits[0].point[1], proper[1], 1e-3));
  });

// Arrowheads.
holds('arrowheadTriangle has its tip side at the end and tight bounds', (i) => ({ tip: point(i), before: point(i), stroke: half(i, 1, 4) }),
  ({ tip, before, stroke }) => {
    const head = arrowhead.arrowheadTriangle(tip, before, stroke);
    if (!head) return tip[0] === before[0] && tip[1] === before[1];
    const { x, y, width, height } = head.bounds;
    return head.points.every(([px, py]) => x <= px && px <= x + width + 1e-9 && y <= py && py <= y + height + 1e-9)
      && Math.min(...head.points.map((at) => Math.hypot(at[0] - tip[0], at[1] - tip[1]))) <= stroke + 1e-6;
  });
holds('maskCoversArrowhead sees a corner inside the mask', (i) => ({ tip: point(i), before: point(i), stroke: half(i, 1, 4), box: rect(i) }),
  ({ tip, before, stroke, box }) => {
    const head = arrowhead.arrowheadTriangle(tip, before, stroke);
    const covers = arrowhead.maskCoversArrowhead(box, head);
    const inside = head?.points.some(([x, y]) => box.x + 0.01 < x && x < box.x + box.width - 0.01 && box.y + 0.01 < y && y < box.y + box.height - 0.01);
    return inside ? covers : !covers || geometry.rectsOverlap(box, head.bounds);
  });

// Side channels: ports stay on the card and stacked cards do not touch.
const graph = (i) => { const count = i(2, 6); return { count, edges: list(i, 1, 8, (n) => ({ from: n(0, count - 1), to: n(0, count - 1), width: n(20, 120), height: n(10, 40) })) }; };
const cards = (count) => Array.from({ length: count }, (_, index) => ({ id: `n${index}`, width: 120, height: 60 }));
const named = (edges) => edges.map(({ from, to }) => ({ from: `n${from}`, to: `n${to}` }));
holds('stackedRoutes gives orthogonal routes between separate cards', graph,
  ({ count, edges }) => {
    const nodes = cards(count); const links = named(edges);
    const sizes = new Map(links.map((edge, index) => [edge, { width: edges[index].width, height: edges[index].height }]));
    const drawing = stacks.stackedRoutes(nodes, [], links, (edge) => sizes.get(edge));
    if (!drawing) return true;
    const placed = [...nodes].sort((a, b) => a.y - b.y);
    return placed.every((card, index) => !index || placed[index - 1].y + placed[index - 1].height <= card.y)
      && [...drawing.paths].every(([edge, { points }]) => {
        const [from, to] = [edge.from, edge.to].map((id) => nodes.find((node) => node.id === id));
        return points.every((at, index) => !index || at[0] === points[index - 1][0] || at[1] === points[index - 1][1])
          && from.y <= points[0][1] && points[0][1] <= from.y + from.height && to.y <= points.at(-1)[1] && points.at(-1)[1] <= to.y + to.height
          && points.every(([x]) => 0 <= x && x <= drawing.contentRight);
      });
  });
holds('labels of stackedRoutes do not overlap', graph,
  ({ count, edges }) => {
    const nodes = cards(count); const links = named(edges);
    const sizes = new Map(links.map((edge, index) => [edge, { width: edges[index].width, height: edges[index].height }]));
    const drawing = stacks.stackedRoutes(nodes, [], links, (edge) => sizes.get(edge));
    const labels = drawing ? [...drawing.paths.values()].map(({ label }) => label) : [];
    return labels.every((label, index) => labels.slice(index + 1).every((other) => !geometry.rectsOverlap(label, other)))
      && labels.every((label) => nodes.every((node) => !geometry.rectsOverlap(label, node)));
  });

// Text and diagnostics.
holds('findMalformedScalar finds the first malformed character', (i) => ({ value: list(i, 0, 5, (n) => pick(n, ['a', '\0', '\ud800', '\udc00', '\ud83d\ude80', '数'])).join('') }),
  ({ value }) => {
    const found = engineering.findMalformedScalar(value);
    if (!found) return value.isWellFormed() && !value.includes('\0');
    const before = value.slice(0, found.offset);
    return before.isWellFormed() && !before.includes('\0') && (value[found.offset] === '\0' || !value.slice(0, found.offset + 2).isWellFormed());
  });
holds('legendFootprint keeps every entry in a row that fits', (i) => ({ labels: list(i, 1, 8, (n) => text(n, 1, 4)), width: i(80, 500) }),
  ({ labels, width }) => {
    const { rows, minWidth, rowCount, extraHeight } = legends.legendFootprint(labels.map((label, index) => ({ kind: String(index), label })), { width });
    return rows.flat().length === labels.length && rowCount === rows.length && extraHeight >= 0
      && (minWidth > width || rows.every((row) => row.reduce((sum, entry) => sum + entry.width, 0) <= width));
  });
holds('measureLegend places entries without overlap', (i) => ({ labels: list(i, 1, 8, (n) => text(n, 1, 4)), width: i(300, 700) }),
  ({ labels, width }) => {
    const { minWidth } = legends.legendFootprint(labels.map((label, index) => ({ kind: String(index), label })), { width });
    if (minWidth > width) return true;
    const { entries } = legends.measureLegend(labels.map((label, index) => ({ kind: String(index), label })), { x: 0, baselineY: 1000, width });
    const boxes = entries.map((entry) => ({ x: entry.x, y: entry.baseline - 10, width: entry.width, height: 14 }));
    return boxes.every((box, index) => box.x + box.width <= width && boxes.slice(index + 1).every((other) => !geometry.rectsOverlap(box, other)));
  });

// Placement and routing helpers.
holds('placeAutomaticLabels moves labels only to free places on the canvas', (i) => ({
  components: list(i, 1, 4, (n) => rect(n)), routes: list(i, 1, 4, (n) => [point(n), point(n)]), sizes: list(i, 4, 4, (n) => ({ width: n(10, 60), height: n(8, 16) })),
}), ({ components, routes, sizes }) => {
  const labels = routes.map(([a, b], index) => ({ relationIndex: index, ...sizes[index], x: (a[0] + b[0]) / 2 - sizes[index].width / 2, y: (a[1] + b[1]) / 2 - sizes[index].height / 2 }));
  const placed = labelling.placeAutomaticLabels({ labels, routes: routes.map((points, relationIndex) => ({ relationIndex, points })), components, titles: [], viewBox: [420, 380] });
  return placed.length === labels.length && placed.every((label, index) => (label.x === labels[index].x && label.y === labels[index].y)
    || (label.x >= 0 && label.y >= 0 && label.x + label.width <= 420 && label.y + label.height <= 380
      && components.every((box) => !geometry.rectsOverlap(label, box)) && placed.every((other, at) => at === index || !geometry.rectsOverlap(label, other))));
}, { numRuns: 1000 });
holds('alignAutomaticFacingPorts keeps the ports on their sides', (i) => ({ gap: i(20, 100), left: rect(i), right: rect(i), start: i(0, 100), end: i(0, 100) }),
  ({ gap, left, right, start, end }) => {
    const from = { ...left, cx: left.x + left.width / 2, cy: left.y + left.height / 2 };
    const x = from.x + from.width + gap;
    const to = { ...right, x, cx: x + right.width / 2, cy: right.y + right.height / 2 };
    const a = [from.x + from.width, from.y + from.height * start / 100]; const b = [x, to.y + to.height * end / 100];
    const next = geometry.alignAutomaticFacingPorts({}, from, to, a, b, 'right', 'left');
    return next.start[0] === a[0] && next.end[0] === b[0] && from.y <= next.start[1] && next.start[1] <= from.y + from.height
      && to.y <= next.end[1] && next.end[1] <= to.y + to.height;
  });
holds('automaticPortRhythmBridge keeps the ends and leaves both sides outward', (i) => ({ a: point(i), b: point(i), from: pick(i, ['left', 'right', 'top', 'bottom']), to: pick(i, ['left', 'right', 'top', 'bottom']) }),
  ({ a, b, from, to }) => {
    const points = geometry.automaticPortRhythmBridge(a, b, from, to);
    return !points || (String(points[0]) === String(a) && String(points.at(-1)) === String(b) && geometry.routeHonorsEndpointSides(points, from, to)
      && points.every((at, index) => !index || at[0] === points[index - 1][0] || at[1] === points[index - 1][1]));
  });
holds('a line crosses a rounded box once exactly if one end is inside', (i) => ({ line: segment(i), box: { ...rect(i), radius: i(0, 20) } }),
  ({ line, box }) => {
    const radius = [Math.min(box.radius, box.width / 2), Math.min(box.radius, box.height / 2)];
    const side = ([x, y]) => {
      const depth = Math.min(x - box.x, y - box.y, box.x + box.width - x, box.y + box.height - y);
      if (depth < -0.01) return -1;
      const dx = Math.max(box.x + radius[0] - x, x - box.x - box.width + radius[0]); const dy = Math.max(box.y + radius[1] - y, y - box.y - box.height + radius[1]);
      if (dx > 0 && dy > 0) { const r = Math.hypot(dx / radius[0], dy / radius[1]); return r > 1.01 ? -1 : r < 0.99 ? 1 : 0; }
      return depth > 0.01 ? 1 : 0;
    };
    const ends = [side(line.start), side(line.end)];
    if (ends.includes(0)) return true;
    const count = crossings.countRoundedRectCrossings(crossings.prepareCrossingPath([line]), box);
    return ends[0] !== ends[1] ? count === 1 : count === 0 || (count === 2 && ends[0] === -1);
  });
holds('analyzeSvgPath reads absolute and relative commands alike', (i) => ({ points: list(i, 2, 6, point) }),
  ({ points }) => {
    const absolute = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x},${y}`).join('');
    const relative = points.map(([x, y], index) => index ? `l${x - points[index - 1][0]} ${y - points[index - 1][1]}` : `m${x} ${y}`).join(' ');
    const [a, b] = [absolute, relative].map((d) => paths.analyzeSvgPath(d));
    return a.ok && b.ok && JSON.stringify(a.subpaths) === JSON.stringify(b.subpaths) && JSON.stringify(a.subpaths[0].points) === JSON.stringify(points)
      && paths.svgPathIsOrthogonal(absolute) === points.every((at, index) => !index || at[0] === points[index - 1][0] || at[1] === points[index - 1][1]);
  });
holds('parseStylesheet keeps the declarations of every rule', (i) => ({ values: list(i, 1, 4, (n) => pick(n, ['red', '"a;b"', 'url(data:x;y)', "'}'", 'var(--x, 1px)', '1px /* ; */ 2px'])) }),
  ({ values }) => {
    const rules = bake.parseStylesheet(values.map((value, index) => `.r${index}{ --v: ${value}; color: red !important }`).join('\n'));
    return rules.length === values.length && rules.every((rule, index) => rule.selector === `.r${index}` && rule.declarations.length === 2
      && rule.declarations[0].value === values[index].replace('/* ; */', '') && rule.declarations[1].important && rule.declarations[1].value === 'red');
  });
// Limit: a quoted address that contains a quote or a parenthesis is not reported.
holds('assertCamoSafeSvg reports a CSS url outside the file', (i) => ({ name: list(i, 1, 4, (n) => pick(n, ['a', '/', '.', '-', '?', '%20'])).join('') }),
  ({ name }) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><style>rect{fill:url("https://x.test/${name}")}</style></svg>`;
    return bake.assertCamoSafeSvg(svg, { assert: false }).problems.some(({ code }) => code === 'svg/external-css-url');
  });

// Brand marks: the name that the list shows finds the mark again.
const marks = brands.listBrandMarks();
holds('findBrandMark finds each mark by its id, title, aliases and domains', (i) => { const mark = pick(i, marks); return { id: mark.id, name: pick(i, [mark.id, mark.title, ...mark.aliases, ...mark.domains.map((domain) => `https://www.${domain}/a?b=1`)]) }; },
  ({ id, name }) => brands.findBrandMark(name)?.id === id);
holds('listBrandMarks lists a mark for each of its names', (i) => { const mark = pick(i, marks); return { id: mark.id, name: pick(i, [mark.id, mark.title, ...mark.aliases, ...mark.domains]) }; },
  ({ id, name }) => brands.listBrandMarks(` ${name.toUpperCase()} `).some((mark) => mark.id === id));
