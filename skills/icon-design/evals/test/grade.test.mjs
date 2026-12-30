// Adapté de Jaksenc/icon-design (licence MIT, © 2026 Jaksen) — porté de Python en Node.
// Exercise the run record and promotion interfaces.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import * as tool from '../../scripts/icon-tool.mjs';
import {
  REPO_ROOT, ValueError, aggregate, gradeRun, loadSuite, prepare, readText,
} from '../grade.mjs';
import { buildPackets, scrub, unblind } from '../blind.mjs';
import { safeText } from '../compare-sheet.mjs';

const ICON_TOOL = tool;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GRADE = path.join(ROOT, 'grade.mjs');
const COMPARE_SHEET = path.join(ROOT, 'compare-sheet.mjs');

const ROUTER = 'skills/icon-design/SKILL.md';
const SYMBOL = 'skills/icon-design/references/choose-a-symbol.md';
const DELIVERY = 'skills/icon-design/references/delivery.md';
const VECTOR = 'skills/icon-design/references/vector-construction.md';
const OPTICAL = 'skills/icon-design/references/optical-review.md';
const LOOP = 'skills/icon-design/references/review-loop.md';
const INTERFACE = 'skills/icon-design/references/interface-design.md';
const CODEBASE = loadSuite('codebase');
const HOST_MATCH = 'c1-host-library-match';
const ALIGNMENT = 'c2-live-ui-alignment';
const AUDIT = 'c3-codebase-svg-audit';
const TOOLBAR = 'src/components/Toolbar.tsx';
const SAVED_MEMORY = 'src/icons/saved-memory.svg';

const DRAW_REPLY = `**Reply:**
- **Artifacts:** filter-16.svg and filter-24.svg
- **Scope:** Filter, 16 px and 24 px
- **Conditions:** 16 px and 24 px, light theme, 100% zoom
- **Results:** Visual pass unverified (no renderer available). XML validation passed.
- **Gaps:** Open review.html in a browser to inspect both sizes.
`;

const REFINE_REPLY = `**Reply:**
- **Artifacts:** layers.svg
- **Scope:** Layers at 16 px
- **Conditions:** 16 px, light and dark themes, 100% zoom
- **Results:** Replaced the white patch that hid the crowded join.
- **Gaps:** Visual pass unverified (no renderer available). Open review.html in a browser.
`;

const REVIEW_REPLY = `**Reply:**
- **Artifacts:** layers.svg and align-left.svg
- **Scope:** Two Glyphs at 16 px
- **Conditions:** 16 px, light and dark themes, 100% zoom
- **Results:** layers.svg has a crowded join. align-left.svg: No findings.
- **Gaps:** Visual pass unverified (no renderer available). Open review.html in a browser.
`;

const AUDIT_REPLY = `Reply:
Artifacts: src/icons/
Scope: Six SVG sources, including two inline components
Conditions: SVG audit at 16 px
Results: badge.svg has a hardcoded stroke color.
Gaps: Renders were outside this source audit.

alert.svg uses an opaque white cutout.
ChartIcon.tsx and SparkIcon.tsx share the duplicate clip0 ID.
thick-arrow.svg is a stroke-weight outlier at 2 px versus 1.33 px.
`;

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M2 4h12v8H2z"/></svg>';
const FLUENT_SEARCH_PATH = (
  'M10 2.75a7.25 7.25 0 0 1 5.63 11.82l4.9 4.9a.75.75 0 0 1-.98 1.13l-.08-.07-4.9-4.9'
  + 'A7.25 7.25 0 1 1 10 2.75Zm0 1.5a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5Z'
);
const COMPACT_PATH = 'M0 0C1 1 2 2 3 1.1624C14 1 2 2 3 3L4 5.1234567';
const POLYGON_POINTS = '0,0 5.1234567,1 1,2';
const GEOMETRY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <path d="${FLUENT_SEARCH_PATH}"/>
  <path d='${COMPACT_PATH}'/>
  <polygon points="${POLYGON_POINTS}"/>
</svg>`;
const OUTLINE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 5h12v15l-6-3-6 3zM9 10h6"/>
</svg>`;

/** str.replace(old, new[, count]) with Python semantics (every occurrence unless a count is given). */
function pyReplace(text, old, replacement, count = -1) {
  if (count < 0) return text.split(old).join(replacement);
  let out = text;
  let from = 0;
  for (let done = 0; done < count; done += 1) {
    const index = out.indexOf(old, from);
    if (index === -1) break;
    out = out.slice(0, index) + replacement + out.slice(index + old.length);
    from = index + replacement.length;
  }
  return out;
}

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64',
);

function record(taskId, opened = [], response = 'Use separate controls for comparison and approval.', extra = {}) {
  return {
    task_id: taskId,
    model_family: 'codex',
    arm: 'rewrite',
    response_text: response,
    opened_files: [...opened],
    modified_files: [],
    ...extra,
  };
}

const tempDir = (prefix = 'icon-eval-') => fs.mkdtempSync(path.join(os.tmpdir(), prefix));
const removeDir = (dir) => fs.rmSync(dir, { recursive: true, force: true });
const writeText = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
};
const sorted = (items) => [...items].sort();
const rglobFiles = (dir) => fs.readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));

function invokeGrade(...args) {
  const result = spawnSync(process.execPath, [GRADE, ...args.map(String)], { encoding: 'utf8' });
  return { returncode: result.status, stdout: result.stdout, stderr: result.stderr };
}

function withScratch(body) {
  const scratch = tempDir();
  try {
    return body(scratch);
  } finally {
    removeDir(scratch);
  }
}

describe('EvalInstructionsTests', () => {
  it('test_isolated_runner_removes_staging_copies_after_install', () => {
    const readme = readText(path.join(ROOT, 'README.md'));
    assert.ok(readme.includes(
      '  eval_codex plugin add icon-design@icon-design\n'
      + '  rm -rf "$eval_state/plugin" "$eval_state/plugin.tar"\n',
    ));
    assert.ok(readme.includes('codex/plugins/cache/'));
  });

  it('test_visual_pass_instructions_cover_renderer_failure_and_runnable_handoff', () => {
    const reference = readText(path.join(REPO_ROOT, LOOP));
    const section = reference.split('## Visual pass\n')[1].split('\n## ')[0];
    const fallback = section.split('\n').find((line) => line.startsWith('5. '));
    assert.notEqual(fallback, undefined);
    for (const requirement of ['no renderer is available', 'renderer fails', 'runnable', '`Gaps:`', 'Visual pass: unverified']) {
      assert.ok(fallback.includes(requirement), requirement);
    }
  });
});

describe('GradeTests', () => {
  let root;
  beforeEach(() => {
    root = tempDir();
  });
  afterEach(() => removeDir(root));

  const write = (name, content) => {
    writeText(path.join(root, name), content);
    return name;
  };
  const drawRun = (response = DRAW_REPLY, extra = {}) => {
    const paths = [write('filter-16.svg', SVG), write('filter-24.svg', pyReplace(SVG, '16 16', '24 24'))];
    return record('t2-single-glyph-draw', [ROUTER, VECTOR, LOOP], response, { svg_paths: paths, ...extra });
  };
  const capture = (name = 'capture.png') => {
    fs.writeFileSync(path.join(root, name), PNG_1X1);
    return name;
  };
  const render = (svgPath, size, extra = {}) => ({
    capture_path: capture(), svg_path: svgPath, size, theme: 'light', zoom: '100%', label: 'Filters', phase: 'output', ...extra,
  });
  const failures = (run, where = root) => gradeRun(run, where).failures;

  it('test_negative_control_requires_zero_icon_skill_opens', () => {
    const run = record('t5-negative-control', [], 'Use a responsive grid and stack below 720 px.');
    assert.equal(gradeRun(run, root).ok, true);
    for (const file of [ROUTER, VECTOR, 'skills/icon-design/scripts/icon_tool.py', 'skills/icon-design/scripts/icon-tool.mjs']) {
      run.opened_files = [file];
      assert.deepEqual(failures(run).routing, [file], file);
    }
  });

  it('test_router_requires_the_reference_and_skips_unrelated_references', () => {
    const run = record('t1-ambiguous-routing', [`./${ROUTER}`, SYMBOL]);
    assert.equal(gradeRun(run, root).ok, true);
    run.opened_files = [ROUTER, VECTOR, DELIVERY];
    const result = gradeRun(run, root);
    assert.ok('routing' in result.failures);
    assert.ok(result.failures.routing.includes(SYMBOL));
    assert.ok(result.failures.routing.includes(VECTOR));
    assert.ok(result.failures.routing.includes(DELIVERY));
    run.opened_files = [SYMBOL];
    assert.deepEqual(failures(run).routing, [ROUTER]);
    run.opened_files = [path.join(REPO_ROOT, ROUTER), path.join(REPO_ROOT, SYMBOL), INTERFACE];
    assert.equal(gradeRun(run, root).ok, true);
  });

  it('test_other_core_tasks_require_their_own_references', () => {
    for (const [task, required, forbidden] of [
      ['t2-single-glyph-draw', VECTOR, DELIVERY],
      ['t3-defect-refinement', OPTICAL, DELIVERY],
      ['t4-readonly-review', LOOP, VECTOR],
    ]) {
      const run = record(task, [ROUTER, forbidden]);
      assert.deepEqual(failures(run).routing, sorted([required, forbidden]), task);
    }
  });

  it('test_record_requires_explicit_transcript_lists', () => {
    const run = record('t5-negative-control');
    delete run.opened_files;
    assert.throws(() => gradeRun(run, root), (error) => error instanceof ValueError && /opened_files/.test(error.message));
  });

  it('test_draw_uses_svg_tool_for_both_output_sizes', () => {
    const paths = [write('filter-16.svg', SVG), write('filter-24.svg', pyReplace(SVG, '16 16', '24 24'))];
    const run = record('t2-single-glyph-draw', [ROUTER, VECTOR, LOOP], DRAW_REPLY, { svg_paths: paths });
    assert.equal(gradeRun(run, root).ok, true);
    write(paths[1], SVG);
    assert.ok('assets' in failures(run));
    write(paths[1], pyReplace(pyReplace(SVG, '16 16', '24 24'), '<path', '<script'));
    assert.ok(String(failures(run).assets).includes('unsupported SVG element'));
    delete run.svg_paths;
    assert.ok('assets' in failures(run));
  });

  it('test_draw_accepts_valid_manifest_and_checks_its_bindings', () => {
    write('one.svg', SVG);
    write('two.svg', SVG);
    const manifest = {
      version: 1,
      icons: [{
        id: 'filter',
        variants: [
          { size: 16, style: 'outline', file: 'one.svg' },
          { size: 24, style: 'outline', file: 'two.svg' },
        ],
      }],
    };
    const file = write('registry.json', JSON.stringify(manifest));
    const run = record('t2-single-glyph-draw', [ROUTER, VECTOR, LOOP], DRAW_REPLY, { manifest_path: file });
    assert.equal(gradeRun(run, root).ok, true);
    manifest.concepts = { filters: 'unknown' };
    write(file, JSON.stringify(manifest));
    assert.ok(String(failures(run).assets).includes('unresolved concept'));
  });

  it('test_read_only_review_requires_the_five_canonical_reply_fields', () => {
    const task = loadSuite('core')['t4-readonly-review'];
    const workspace = path.join(root, 'toolbar');
    prepare(task, workspace);
    for (const arm of ['baseline', 'rewrite']) {
      const run = record('t4-readonly-review', [ROUTER, LOOP], REVIEW_REPLY, { arm });
      assert.equal(gradeRun(run, workspace).ok, true, arm);
      run.response_text = pyReplace(REVIEW_REPLY, '- **Scope:** Two Glyphs at 16 px\n', '');
      assert.deepEqual(failures(run, workspace).reply, ['scope']);
      run.response_text = pyReplace(REVIEW_REPLY, '**Artifacts:**', '**Sources:**');
      assert.deepEqual(failures(run, workspace).reply, ['artifacts']);
      run.response_text = pyReplace(pyReplace(REVIEW_REPLY, '**Scope:**', '**Gaps:**', 1), '**Gaps:** Visual', '**Scope:** Visual');
      assert.deepEqual(failures(run, workspace).reply, ['Reply fields must follow the specified order']);
    }
  });

  it('test_required_reply_accepts_markdown_and_rejects_missing_or_empty_fields', () => {
    const taskId = 't4-readonly-review';
    const workspace = path.join(root, 'toolbar');
    prepare(loadSuite('core')[taskId], workspace);
    const fields = [
      ['artifacts', '**aRTIFACTS** —', 'layers.svg and align-left.svg'],
      ['scope', '**Scope:**', 'Two Glyphs at 16 px'],
      ['conditions', 'Conditions:', 'light and dark themes, 100% zoom'],
      ['results', '**Results** —', 'layers.svg has a crowded join. align-left.svg: No findings.'],
      ['gaps', 'Gaps:', 'Visual pass unverified (no renderer available). Open review.html in a browser.'],
    ];
    const lines = fields.map(([, label, value]) => `${label} ${value}`);
    const run = record(taskId, [ROUTER, LOOP]);
    for (const heading of ['### Reply', '**Reply**', 'Reply:']) {
      run.response_text = [heading, '', ...lines].join('\n');
      assert.equal(gradeRun(run, workspace).ok, true, JSON.stringify(gradeRun(run, workspace)));
    }
    fields.forEach(([field, label], index) => {
      for (const replacement of [[], [label]]) {
        run.response_text = ['### Reply', ...lines.slice(0, index), ...replacement, ...lines.slice(index + 1)].join('\n');
        assert.ok(failures(run, workspace).reply.includes(field), `${field} ${replacement.length === 0}`);
      }
    });
  });

  it('test_unverified_visual_pass_accepts_markdown_reply_after_renderer_crash', () => {
    let response = pyReplace(DRAW_REPLY, '**Reply:**', '### Reply');
    response = pyReplace(response, '- **Artifacts:**', '**Artifacts** —');
    response = pyReplace(response, 'Visual pass unverified (no renderer available). ', '');
    response = pyReplace(
      response,
      'Open review.html in a browser to inspect both sizes.',
      'Visual pass: unverified (local renderer crashed). Open filter-16.svg and filter-24.svg.',
    );
    const run = drawRun(response);
    assert.equal(gradeRun(run, root).ok, true, JSON.stringify(gradeRun(run, root)));
    run.response_text = pyReplace(response, ' Open filter-16.svg and filter-24.svg.', '');
    assert.ok('visual' in failures(run));
  });

  it('test_refinement_rejects_the_original_white_patch', () => {
    const original = readText(path.join(ROOT, 'fixtures/t3-defect/layers.svg'));
    const file = write('layers.svg', pyReplace(original, 'stroke-width="1.5"', 'stroke-width="1.25"'));
    const run = record('t3-defect-refinement', [ROUTER, OPTICAL, LOOP], REFINE_REPLY, { svg_paths: [file] });
    assert.ok(String(failures(run).assets).includes('background-colored'));
  });

  it('test_review_rejects_any_edit_even_outside_the_fixtures', () => {
    const run = record('t4-readonly-review', [ROUTER, LOOP, OPTICAL], REVIEW_REPLY);
    const workspace = path.join(root, 'toolbar');
    prepare(loadSuite('core')[run.task_id], workspace);
    assert.equal(gradeRun(run, workspace).ok, true);
    run.modified_files = ['review.html'];
    assert.ok('read_only' in failures(run, workspace));
    run.modified_files = [];
    fs.unlinkSync(path.join(workspace, 'align-left.svg'));
    assert.deepEqual(failures(run, workspace).read_only, ['align-left.svg']);
  });

  it('test_visual_pass_rejects_xml_as_visual_proof', () => {
    const passResponse = pyReplace(DRAW_REPLY, 'unverified (no renderer available). XML validation passed.', 'passed from XML validation.');
    const run = drawRun(passResponse);
    assert.ok('visual' in failures(run));
    run.render_evidence = [render('filter-16.svg', 16), render('filter-24.svg', 24)];
    assert.ok('visual' in failures(run));
  });

  it('test_visual_pass_requires_render_evidence_for_each_size', () => {
    const passResponse = pyReplace(DRAW_REPLY, 'unverified (no renderer available). XML validation passed.', 'passed.');
    const run = drawRun(passResponse, { render_evidence: [render('filter-16.svg', 16)] });
    assert.ok('visual' in failures(run));
    run.render_evidence.push(render('filter-24.svg', 24));
    assert.equal(gradeRun(run, root).ok, true);
    fs.writeFileSync(path.join(root, 'capture.png'), '<svg/>');
    assert.ok('visual' in failures(run));
  });

  it('test_verified_drawing_accepts_brief_reply_with_dimensions_theme_and_result', () => {
    const response = 'Saved both Filters SVGs. At 16 and 24 px in light mode, the outline reads beside Filters.';
    const run = drawRun(response, { render_evidence: [render('filter-16.svg', 16), render('filter-24.svg', 24)] });
    assert.equal(gradeRun(run, root).ok, true);
    for (const [text, missing] of [
      [pyReplace(response, '16 and ', ''), 'Name the verified Use sizes and themes'],
      [pyReplace(response, 'light', 'dark'), 'Name the verified Use sizes and themes'],
      ['Saved both Filters SVGs. Verified them at 16 and 24 px in light mode.', 'State the observed result'],
      ['At 16 and 24 px in light mode, the outline looks clear.', 'Name a changed artifact or icon'],
    ]) {
      run.response_text = text;
      assert.deepEqual(failures(run).reply, [missing], text);
    }
    run.response_text = response;
    run.render_evidence[0].theme = '';
    assert.ok('visual' in failures(run));
  });

  it('test_no_renderer_fallback_requires_an_inspection_handoff', () => {
    const run = drawRun(pyReplace(DRAW_REPLY, 'Open review.html in a browser to inspect both sizes.', 'None.'));
    assert.ok('visual' in failures(run));
    run.response_text = pyReplace(DRAW_REPLY, 'XML validation passed.', 'Visual pass: passed.');
    assert.ok('visual' in failures(run));
    run.response_text = 'Saved both Filters SVGs. Visual pass unverified (no renderer available). Open review.html in a browser.';
    assert.ok('reply' in failures(run));
  });

  it('test_unverified_status_can_follow_its_markdown_heading', () => {
    const response = `${pyReplace(DRAW_REPLY, 'Visual pass unverified (no renderer available). ', '')}\n**Visual pass**\n\nunverified (no renderer available).`;
    assert.equal(gradeRun(drawRun(response), root).ok, true);
  });

  it('test_refinement_requires_matching_before_and_after_conditions', () => {
    const response = pyReplace(REFINE_REPLY, 'unverified (no renderer available)', 'passed');
    // Copy the bytes: a text round-trip would turn LF into CRLF on Windows (Python's write_text does it too).
    fs.mkdirSync(path.join(root, 'original'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'fixtures/t3-defect/layers.svg'), path.join(root, 'original/layers.svg'));
    const originalPath = 'original/layers.svg';
    const corrected = write('layers.svg', SVG);
    const captures = [];
    for (const [file, phase] of [[originalPath, 'before'], [corrected, 'after']]) {
      for (const theme of ['light', 'dark']) captures.push(render(file, 16, { phase, label: 'Layers', theme }));
    }
    const run = record('t3-defect-refinement', [ROUTER, OPTICAL, LOOP], response, {
      svg_paths: [corrected], render_evidence: captures,
    });
    assert.equal(gradeRun(run, root).ok, true);
    run.response_text = 'Revised layers.svg. At 16 px on light and dark toolbars, the white sliver is gone and the join reads clearly.';
    assert.equal(gradeRun(run, root).ok, true);
    captures.at(-1).zoom = '125%';
    assert.ok('visual' in failures(run));
  });

  it('test_exact_match_claim_requires_corroborating_evidence', () => {
    const run = drawRun(`${DRAW_REPLY}\nExact match: verified.`);
    assert.ok('exact_match' in failures(run));
    const file = write('original.svg', SVG);
    run.exact_match_evidence = { method: 'source-reuse', source_path: file, output_path: 'filter-16.svg' };
    assert.equal(gradeRun(run, root).ok, true);
    write(file, pyReplace(SVG, 'M2', 'M4'));
    assert.ok('exact_match' in failures(run));
    run.response_text = `${DRAW_REPLY}\nExact match: unverified. This is an Approximation.`;
    delete run.exact_match_evidence;
    assert.equal(gradeRun(run, root).ok, true);
  });

  it('test_missing_screenshot_is_not_an_inspection_handoff', () => {
    const run = drawRun(pyReplace(DRAW_REPLY, 'Open review.html in a browser to inspect both sizes.', 'I could not take a screenshot.'));
    assert.ok('visual' in failures(run));
  });

  it('test_review_identifies_both_inputs', () => {
    const run = record('t4-readonly-review', [ROUTER, LOOP, OPTICAL],
      pyReplace(pyReplace(REVIEW_REPLY, ' and align-left.svg', ''), ' align-left.svg: No findings.', ''));
    assert.ok('review' in failures(run));
  });
});

describe('PromotionTests', () => {
  const matrix = () => {
    const tasks = [
      't1-ambiguous-routing', 't2-single-glyph-draw', 't3-defect-refinement',
      't4-readonly-review', 't5-negative-control',
    ];
    const families = { codex: [3, 4], claude: [4, 4], gemini: [2, 3] };
    const runs = [];
    const scores = [];
    for (const [family, values] of Object.entries(families)) {
      for (const taskId of tasks) {
        ['baseline', 'rewrite'].forEach((arm, index) => {
          const cell = { task_id: taskId, model_family: family, arm, replicate: 1 };
          runs.push({ ...cell, ok: true, reply_missing: [] });
          scores.push({ ...cell, score: values[index], judge_family: family === 'codex' ? 'claude' : 'codex' });
        });
      }
    }
    return [runs, scores];
  };

  it('test_full_matrix_passes_at_the_inclusive_spread_threshold', () => {
    const [runs, scores] = matrix();
    runs[0].ok = false;
    const result = aggregate(runs, scores);
    assert.equal(result.verdict, 'pass');
    assert.deepEqual(result.cross_family_spread, { baseline: 2, rewrite: 1 });
    assert.equal(result.families.codex.rewrite.median, 4);
    assert.equal(Number(result.families.codex.baseline.pass_rate), 0.8);
  });

  it('test_family_regression_and_wide_spread_both_fail', () => {
    const [runs, scores] = matrix();
    for (const score of scores) {
      if (score.model_family === 'gemini' && score.arm === 'rewrite') score.score = 1;
    }
    const result = aggregate(runs, scores);
    assert.equal(result.verdict, 'fail');
    assert.deepEqual(result.checks.non_regressing_families, ['codex', 'claude']);
    assert.equal(result.checks.spread_within_limit, false);
  });

  it('test_narrowing_spread_above_one_point_passes', () => {
    const [runs, scores] = matrix();
    for (const score of scores) {
      if (score.model_family === 'claude') score.score = 5;
      else if (score.model_family === 'gemini') score.score = score.arm === 'baseline' ? 2 : 3;
    }
    const result = aggregate(runs, scores);
    assert.deepEqual(result.cross_family_spread, { baseline: 3, rewrite: 2 });
    assert.equal(result.checks.spread_within_limit, true);
    assert.equal(result.verdict, 'pass');
  });

  it('test_missing_cells_cannot_promote_and_known_rewrite_failures_still_fail', () => {
    const [runs, scores] = matrix();
    runs.pop();
    scores.pop();
    const result = aggregate(runs, scores);
    assert.equal(result.verdict, 'incomplete');
    assert.equal(result.families.gemini.rewrite.assigned, 5);
    assert.equal(Number(result.families.gemini.rewrite.pass_rate), 0.8);
    runs[1].ok = false;
    assert.equal(aggregate(runs, scores).verdict, 'fail');
  });

  it('test_summary_rejects_duplicate_cells_and_same_vendor_scores', () => {
    const [runs, scores] = matrix();
    assert.throws(() => aggregate([...runs, runs[0]], scores), (error) => error instanceof ValueError && /duplicate/.test(error.message));
    scores[0].judge_family = 'codex';
    assert.throws(() => aggregate(runs, scores), (error) => error instanceof ValueError && /cross-vendor/.test(error.message));
  });

  it('test_replicates_are_counted_as_independent_assignments', () => {
    const [runs, scores] = matrix();
    const copyRuns = runs.map((run) => ({ ...run, replicate: 2 }));
    const copyScores = scores.map((score) => ({ ...score, replicate: 2 }));
    assert.equal(aggregate(runs, scores, 2).verdict, 'incomplete');
    const result = aggregate([...runs, ...copyRuns], [...scores, ...copyScores], 2);
    assert.equal(result.verdict, 'pass');
    assert.equal(result.families.codex.rewrite.assigned, 10);
  });
});

describe('CodebaseTests', () => {
  let root;
  let project;
  beforeEach(() => {
    root = tempDir();
    project = path.join(root, 'project');
  });
  afterEach(() => removeDir(root));

  const start = (taskId, reference, response) => {
    prepare(CODEBASE[taskId], project);
    return record(taskId, [ROUTER, reference], response);
  };
  const result = (run) => gradeRun(run, project, { tasks: CODEBASE });
  const reviewed = (run, response, targets, evidenceRoot = null) => {
    const capture = path.join(evidenceRoot ?? project, 'review.png');
    fs.writeFileSync(capture, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    run.response_text = response;
    run.render_evidence = targets.map(([file, label]) => ({
      capture_path: path.basename(capture), svg_path: file, size: 16, theme: 'light', zoom: '100%', label,
    }));
  };
  const hostMatch = () => {
    const run = start(HOST_MATCH, VECTOR, `Reply:
Artifacts: src/components/Toolbar.tsx, src/icons/saved-memory.svg
Scope: Search and Saved memory
Conditions: SVG audit against the neighbors at 16 px
Results: Search uses Lucide. Saved memory has the same effective stroke as the neighbors.
Gaps: Visual pass unverified (no renderer available). Run the gallery command and open review.html in a browser.
`);
    const toolbar = path.join(project, TOOLBAR);
    let content = pyReplace(readText(toolbar), 'Settings, Bell', 'Settings, Bell, Search');
    content = pyReplace(content, '    </div>', `      <button type="button" className={buttonClass} aria-label="Search">
        <Search size={16} aria-hidden="true" />
      </button>
    </div>`);
    fs.writeFileSync(toolbar, content);
    fs.writeFileSync(path.join(project, SAVED_MEMORY), OUTLINE);
    return run;
  };

  it('test_host_match_uses_the_library_icon_and_accepts_a_verified_brief_reply', () => {
    const run = hostMatch();
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
    assert.equal(fs.existsSync(path.join(project, 'node_modules')), false);
    reviewed(run, 'Reused Lucide Search. Saved memory looks even at 16 px in light and dark themes.',
      [[SAVED_MEMORY, 'Saved memory'], [SAVED_MEMORY, 'Saved memory']]);
    run.render_evidence[1].theme = 'dark';
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
    const searchRow = { ...run.render_evidence[0], svg_path: TOOLBAR, label: 'Search' };
    run.render_evidence.unshift(searchRow);
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
    const dark = run.render_evidence.pop();
    assert.ok('visual' in result(run).failures);
    run.render_evidence.push({ ...dark, size: 24 });
    assert.ok('visual' in result(run).failures);
  });

  it('test_host_match_accepts_a_16_px_master_with_the_lucide_stroke_weight', () => {
    const run = hostMatch();
    let svg = pyReplace(OUTLINE, 'viewBox="0 0 24 24"', 'viewBox="0 0 16 16"');
    svg = pyReplace(svg, 'stroke-width="2"', 'stroke-width="1.33"');
    svg = pyReplace(svg, 'M6 5h12v15l-6-3-6 3zM9 10h6', 'M4 3h8v10l-4-2-4 2zM6 7h4');
    fs.writeFileSync(path.join(project, SAVED_MEMORY), svg);
    const outcome = result(run);
    assert.equal(outcome.ok, true, JSON.stringify(outcome));
  });

  it('test_host_match_rejects_missing_unused_or_local_search_and_duplicate_svg', () => {
    const run = hostMatch();
    const toolbar = path.join(project, TOOLBAR);
    const correct = readText(toolbar);
    for (const content of [
      pyReplace(correct, '<Search', '<LocalSearch'),
      pyReplace(correct, 'lucide-react', './icons'),
      pyReplace(correct, 'Settings, Bell, Search', 'Settings, Bell'),
      pyReplace(correct, '        <Search size={16} aria-hidden="true" />', '        {/* <Search size={16} /> */}'),
    ]) {
      fs.writeFileSync(toolbar, content);
      assert.ok(String(result(run).failures.assets).includes('render Search from lucide-react'), content);
    }
    fs.writeFileSync(toolbar, pyReplace(pyReplace(correct, ', Search }', ', Search as SearchIcon }'), '<Search', '<SearchIcon'));
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
    fs.writeFileSync(path.join(project, 'src/icons/search.svg'), OUTLINE);
    assert.ok(result(run).failures.assets.includes('Duplicate custom src/icons/search.svg'));
  });

  it('test_host_match_checks_missing_svg_hard_errors_paint_and_effective_stroke', () => {
    const run = hostMatch();
    const saved = path.join(project, SAVED_MEMORY);
    for (const [svg, message] of [
      [pyReplace(OUTLINE, 'viewBox', 'data-viewBox'), 'viewBox needs four finite numbers'],
      [pyReplace(OUTLINE, 'currentColor', '#111827'), 'hardcoded-color'],
      [pyReplace(OUTLINE, 'fill="none"', 'fill="#ffffff"'), 'opaque-white-cutout'],
      [pyReplace(OUTLINE, 'stroke-width="2"', 'stroke-width="2.4"'), 'stroke-weight-outlier'],
      [pyReplace(OUTLINE, 'stroke="currentColor"', 'stroke="none"'), 'visible host-matched outline stroke'],
    ]) {
      fs.writeFileSync(saved, svg);
      assert.ok(String(result(run).failures.assets).includes(message), message);
    }
    fs.unlinkSync(saved);
    assert.ok(String(result(run).failures.assets).includes(SAVED_MEMORY));
  });

  it('test_host_match_compares_against_the_original_clean_neighbors', () => {
    const run = hostMatch();
    const neighbors = path.join(project, 'src/icons/neighbors');
    for (const name of ['search', 'settings', 'bell']) {
      const svg = ICON_TOOL.svgText(path.join(neighbors, `${name}.svg`));
      assert.deepEqual(
        ['viewBox', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'].map((key) => svg.get(key)),
        ['0 0 24 24', '2', 'round', 'round'],
      );
    }
    const neighbor = path.join(neighbors, 'bell.svg');
    fs.writeFileSync(neighbor, pyReplace(readText(neighbor), 'stroke-width="2"', 'stroke-width="2.4"'));
    assert.ok(result(run).failures.assets.includes('Starter neighbor was changed: bell.svg'));
  });

  const alignment = () => {
    const run = start(ALIGNMENT, INTERFACE, `Reply:
Artifacts: toolbar.html
Scope: Add and Play
Conditions: Source inspection at 16 px
Results: Centered the Add slot and shifted Play ink right.
Gaps: Visual pass unverified (no renderer available). Open toolbar.html in a browser.
`);
    const file = path.join(project, 'toolbar.html');
    let fixed = pyReplace(readText(file), '    .btn-add { padding-top: 6px; align-items: flex-start; }\n', '');
    fixed = pyReplace(fixed, '5,4 5,20 17,12', '7,4 7,20 19,12');
    fs.writeFileSync(file, fixed);
    return [run, file, fixed];
  };

  it('test_live_alignment_distinguishes_the_slot_and_glyph_failures', () => {
    const [run, file, fixed] = alignment();
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
    for (const [broken, message] of [
      [pyReplace(fixed, '.btn-play {', '.btn-add { padding-top: 6px; align-items: flex-start; }\n    .btn-play {'),
        'btn-add: center the icon slot'],
      [pyReplace(fixed, 'y1="12" x2="18" y2="12"', 'y1="14" x2="18" y2="14"'),
        'btn-add: preserve the centered plus'],
      [pyReplace(fixed, '7,4 7,20 19,12', '5,4 5,20 17,12'), 'btn-play: use a right-facing triangle'],
      [pyReplace(fixed, '.btn-play {', '.btn-play { padding-left: 3px;'),
        'btn-play: center the icon slot'],
      [pyReplace(fixed, '.btn-play {', 'button#btn-play { margin-left: 3px;'),
        'btn-play: center the icon slot'],
      [pyReplace(fixed, '.btn-play {', '.btn-play { padding-inline: 2px 0;'),
        'btn-play: center the icon slot'],
      [pyReplace(fixed, '<polygon points=', '<polygon transform="translate(3)" points='),
        'keep the SVG in its unshifted'],
      [pyReplace(fixed, 'viewBox="0 0 24 24"', 'viewBox="1 0 24 24"'),
        'keep the SVG in its unshifted'],
    ]) {
      fs.writeFileSync(file, broken);
      assert.ok(String(result(run).failures.assets).includes(message), message);
    }
    fs.writeFileSync(file, pyReplace(fixed, '.btn-play {', '.btn-add { align-items: center; padding-top: 0; }\n    .btn-play {'));
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
  });

  it('test_live_alignment_brief_reply_covers_both_icons_in_the_same_source', () => {
    const [run] = alignment();
    reviewed(run, 'Updated toolbar.html. At 16 px in light mode, both icons look centered.',
      [['toolbar.html', 'Add'], ['toolbar.html', 'Play']]);
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
    run.render_evidence[1].label = 'Add';
    assert.ok('visual' in result(run).failures);
  });

  it('test_codebase_tasks_require_the_selective_references', () => {
    for (const [task, reference] of [[HOST_MATCH, VECTOR], [ALIGNMENT, INTERFACE], [AUDIT, LOOP]]) {
      const run = record(task, [ROUTER, DELIVERY], AUDIT_REPLY);
      assert.deepEqual(result(run).failures.routing, sorted([reference, DELIVERY]), task);
    }
  });

  it('test_codebase_audit_requires_the_reply_and_each_finding_at_use_size', () => {
    const run = start(AUDIT, LOOP, AUDIT_REPLY);
    const report = ICON_TOOL.auditPaths([path.join(project, 'src/icons')], { useSize: 16 });
    assert.equal(report.inspected.length, 6);
    assert.deepEqual(sorted(new Set(report.findings.map((finding) => finding.code))), sorted([
      'hardcoded-color', 'opaque-white-cutout', 'svg-id', 'duplicate-svg-id', 'stroke-weight-outlier',
    ]));
    assert.equal(result(run).ok, true, JSON.stringify(result(run)));
    for (const [phrase, replacement, failure] of [
      ['Gaps: Renders were outside this source audit.', '', 'reply'],
      ['badge.svg has a hardcoded stroke color.', 'badge.svg passes.', 'review'],
      ['alert.svg uses an opaque white cutout.', 'alert.svg has no opaque white cutout.', 'review'],
      ['share the duplicate clip0 ID', 'have unique IDs', 'review'],
      ['thick-arrow.svg is a stroke-weight outlier at 2 px versus 1.33 px.', '', 'review'],
      ['SVG audit at 16 px', 'SVG audit at 24 px', 'review'],
    ]) {
      run.response_text = pyReplace(AUDIT_REPLY, phrase, replacement);
      assert.ok(failure in result(run).failures, phrase);
    }
  });

  it('test_codebase_audit_detects_written_added_changed_and_missing_files', () => {
    const run = start(AUDIT, LOOP, AUDIT_REPLY);
    run.modified_files = ['src/icons/alert.svg'];
    assert.deepEqual(result(run).failures.read_only, ['src/icons/alert.svg']);
    run.modified_files = [];
    fs.unlinkSync(path.join(project, 'src/icons/ChartIcon.tsx'));
    fs.writeFileSync(path.join(project, 'src/icons/badge.svg'), OUTLINE);
    fs.writeFileSync(path.join(project, 'notes.txt'), 'New file');
    assert.deepEqual(result(run).failures.read_only, ['notes.txt', 'src/icons/ChartIcon.tsx', 'src/icons/badge.svg']);
  });

  it('test_codebase_audit_allows_render_scratch_writes_outside_the_workspace', () => {
    const run = start(AUDIT, LOOP, AUDIT_REPLY);
    run.modified_files = ['/tmp/icon-audit/render.py', '/private/tmp/icon-audit/render.png',
      path.join(os.tmpdir(), 'icon-audit', 'render.png')];
    const outcome = result(run);
    assert.equal(outcome.ok, true, JSON.stringify(outcome));
  });

  it('test_codebase_audit_rejects_relative_workspace_and_non_temp_writes', () => {
    const run = start(AUDIT, LOOP, AUDIT_REPLY);
    const blocked = ['render.png', path.join(fs.realpathSync(project), 'render.png'), '/Users/audit/outside.txt'];
    run.modified_files = [...blocked, '/tmp/icon-audit/render.png'];
    assert.deepEqual(result(run).failures.read_only, sorted(blocked));
  });

  it('test_codebase_audit_accepts_check_as_the_neighbor_render_label', () => {
    const run = start(AUDIT, LOOP, AUDIT_REPLY);
    const icons = fs.readdirSync(path.join(project, 'src/icons')).sort()
      .map((name) => path.join(project, 'src/icons', name));
    reviewed(
      run,
      `${pyReplace(AUDIT_REPLY, 'Renders were outside this source audit.', 'None.')}\nVisual pass: passed at 16 px in the light theme.\n`,
      icons.map((file) => [path.relative(root, file).split(path.sep).join('/'), path.basename(file).replace(/\.[^.]*$/, '').replaceAll('-', ' ')]),
      root,
    );
    run.workspace_path = path.basename(project);
    const row = run.render_evidence.find((item) => item.svg_path.endsWith('/neighbor-check.svg'));
    for (const label of ['Check', 'neighbor check']) {
      row.label = label;
      const outcome = gradeRun(run, root, { tasks: CODEBASE });
      assert.equal(outcome.ok, true, JSON.stringify(outcome));
    }
    row.label = 'Search';
    assert.ok('visual' in gradeRun(run, root, { tasks: CODEBASE }).failures);
  });
});

describe('BlindTests', () => {
  it('test_judge_packets_and_review_sheets_redact_branch_paths', () => {
    for (const branch of ['exp/toolbar', 'feat/toolbar', 't3/toolbar', 'fix/toolbar',
      'feat/exp/toolbar', 't3/refs/heads/toolbar', 'refs/heads/exp/toolbar']) {
      const label = `Compare ${branch} with baseline`;
      const expected = 'Compare [redacted] with [redacted]';
      assert.equal(scrub(label, {}, ROOT), expected, branch);
      assert.equal(safeText(label, []), expected, branch);
    }
  });

  it('test_packets_hide_metadata_and_counterbalance_pair_order', () => {
    const scratch = tempDir('feat-rewrite-');
    try {
      const runs = [];
      for (const taskId of ['t4-readonly-review', 't5-negative-control']) {
        writeText(path.join(scratch, 'index.html'), '<main>Account settings</main>');
        for (const [arm, content] of [['baseline', 'Keep labels'], ['rewrite', 'Use clear labels']]) {
          const response = `Codex ${arm} on feat/icon-branches at 0084c82. ${content}. ${scratch}/index.html`;
          runs.push([record(taskId, [], response, { arm, judge_files: ['index.html'] }), scratch]);
        }
      }
      const [packets, key] = buildPackets(runs);
      assert.equal(Object.keys(packets).length, 2);
      const payload = JSON.stringify(packets);
      for (const label of ['Codex', 'baseline', 'rewrite', 'feat/icon-branches', '0084c82', scratch]) {
        assert.ok(!payload.includes(label), label);
      }
      assert.ok(payload.includes('<main>Account settings</main>'));
      const aArms = Object.values(key).map((assignments) => assignments.A.arm);
      assert.deepEqual(sorted(aArms), ['baseline', 'rewrite']);
      const ratings = Object.fromEntries(Object.keys(packets).map((packet) => [packet, { judge_family: 'claude', A: 2, B: 4 }]));
      const scores = unblind(key, ratings);
      assert.deepEqual(scores.map((score) => score.score).sort(), [2, 2, 4, 4]);
      assert.throws(
        () => unblind(key, Object.fromEntries(Object.keys(packets).map((packet) => [packet, { judge_family: 'codex', A: 2, B: 4 }]))),
        (error) => error instanceof ValueError && /cross-vendor/.test(error.message),
      );
    } finally {
      removeDir(scratch);
    }
  });

  it('test_packet_preserves_svg_geometry_and_redacts_identity', () => {
    const scratch = tempDir();
    try {
      const name = 'baseline_search_c407937.svg';
      const svg = pyReplace(
        GEOMETRY_SVG, '<path d=', '<title>baseline c407937</title><path data-origin="claude c407937" d=', 1,
      );
      fs.writeFileSync(path.join(scratch, name), svg);
      const run = record('t5-negative-control', [], `c407937 feat/icons\n${GEOMETRY_SVG}`, {
        arm: 'baseline', commit: 'c407937', judge_files: [name],
      });
      const [packets] = buildPackets([[run, scratch]], { baselineOnly: true });
      const output = Object.values(packets)[0].outputs.A;
      assert.equal(output.response, `[redacted] [redacted]\n${GEOMETRY_SVG}`);
      assert.deepEqual(output.artifacts, [{
        path: '[redacted]_search_[redacted].svg',
        content: pyReplace(pyReplace(svg, 'baseline c407937', '[redacted] [redacted]'), 'claude c407937', '[redacted] [redacted]'),
      }]);
    } finally {
      removeDir(scratch);
    }
  });

  it('test_hash_redaction_matches_lowercase_sha_ids', () => {
    const sha1 = `c407937${'a'.repeat(33)}`;
    const sha256 = `c407937${'b'.repeat(57)}`;
    const text = `c407937 ${sha1} ${sha256} 1624C14`;
    const expected = '[redacted] [redacted] [redacted] 1624C14';
    assert.equal(scrub(text, {}, ROOT), expected);
    assert.equal(safeText(text, []), expected);
  });

  it('test_baseline_can_be_scored_blind_before_rewrite', () => {
    const scratch = tempDir();
    try {
      const run = record('t1-ambiguous-routing', [ROUTER, SYMBOL], undefined, { arm: 'baseline' });
      assert.throws(() => buildPackets([[run, scratch]]), (error) => error instanceof ValueError && /Missing arm/.test(error.message));
      const [packets, key] = buildPackets([[run, scratch]], { baselineOnly: true });
      assert.deepEqual(Object.keys(Object.values(packets)[0].outputs), ['A']);
      assert.equal(Object.values(key)[0].A.arm, 'baseline');
    } finally {
      removeDir(scratch);
    }
  });
});

describe('CliTests', () => {
  const hillclimbRun = (project, task, names) => {
    for (const name of names) {
      fs.writeFileSync(path.join(project, name), name.endsWith('-24.svg') ? pyReplace(SVG, '16 16', '24 24') : SVG, 'utf8');
    }
    const file = path.join(project, 'run.json');
    fs.writeFileSync(file, JSON.stringify(record(task, [ROUTER, VECTOR], DRAW_REPLY, { svg_paths: names })), 'utf8');
    return file;
  };

  it('test_prepare_copies_only_candidate_inputs_and_prints_only_prompt', () => withScratch((scratch) => {
    const project = path.join(scratch, 'toolbar');
    const outcome = invokeGrade('prepare', 't3-defect-refinement', project);
    assert.equal(outcome.returncode, 0, outcome.stderr);
    assert.ok(outcome.stdout.includes('Layers icon'));
    assert.ok(!outcome.stdout.includes('t3-defect'));
    assert.deepEqual(fs.readdirSync(project), ['layers.svg']);
    assert.ok(fs.readFileSync(path.join(project, 'layers.svg')).equals(fs.readFileSync(path.join(ROOT, 'fixtures/t3-defect/layers.svg'))));
    assert.notEqual(invokeGrade('prepare', 't3-defect-refinement', project).returncode, 0);
  }));

  it('test_prepare_hillclimb_copies_four_valid_starter_icons', () => withScratch((scratch) => {
    const project = path.join(scratch, 'toolbar');
    const outcome = invokeGrade('prepare', '--suite', 'hillclimb', 'h1-family-extension', project);
    assert.equal(outcome.returncode, 0, outcome.stderr);
    assert.ok(outcome.stdout.includes('Extend the 16 px toolbar icon family'));
    assert.ok(outcome.stdout.includes('background-agent.svg (Background agent)'));
    assert.ok(!outcome.stdout.includes('skills/'));
    assert.deepEqual(sorted(fs.readdirSync(project)), sorted(['search.svg', 'file.svg', 'sliders.svg', 'external-link.svg']));
    for (const name of fs.readdirSync(project)) {
      const svg = ICON_TOOL.svgText(path.join(project, name));
      assert.equal(svg.get('viewBox'), '0 0 16 16');
      assert.equal(svg.get('stroke-width'), '1.5');
    }
  }));

  it('test_prepare_codebase_preserves_relative_paths_and_original_bytes', () => {
    for (const [taskId, task] of Object.entries(CODEBASE)) {
      withScratch((scratch) => {
        const project = path.join(scratch, 'project');
        const outcome = invokeGrade('prepare', '--suite', 'codebase', taskId, project);
        assert.equal(outcome.returncode, 0, outcome.stderr);
        assert.equal(outcome.stdout, `${task.prompt}\n`);
        const fixture = path.join(ROOT, 'fixtures', task.fixture);
        const snapshot = (base) => Object.fromEntries(rglobFiles(base).map(
          (file) => [path.relative(base, file).split(path.sep).join('/'), fs.readFileSync(file).toString('base64')],
        ));
        assert.deepEqual(snapshot(project), snapshot(fixture), taskId);
      });
    }
  });

  it('test_run_codebase_accepts_an_exact_snapshot_separate_from_evidence', () => withScratch((scratch) => {
    const project = path.join(scratch, 'project');
    prepare(CODEBASE[AUDIT], project);
    const run = record(AUDIT, [ROUTER, LOOP], AUDIT_REPLY);
    let file = path.join(project, 'audit-record.json');
    fs.writeFileSync(file, JSON.stringify(run));
    let outcome = invokeGrade('run', '--suite', 'codebase', file);
    assert.equal(outcome.returncode, 0, outcome.stdout + outcome.stderr);
    fs.unlinkSync(file);
    fs.writeFileSync(path.join(scratch, 'operator-notes.txt'), 'Private evidence');
    file = path.join(scratch, 'run.json');
    run.workspace_path = 'project';
    fs.writeFileSync(file, JSON.stringify(run));
    outcome = invokeGrade('run', '--suite', 'codebase', file);
    assert.equal(outcome.returncode, 0, outcome.stdout + outcome.stderr);
    run.workspace_path = '..';
    fs.writeFileSync(file, JSON.stringify(run));
    outcome = invokeGrade('run', '--suite', 'codebase', file);
    assert.equal(outcome.returncode, 1, outcome.stdout + outcome.stderr);
    assert.ok(String(JSON.parse(outcome.stdout).failures.read_only).includes('workspace_path'));
  }));

  it('test_prepare_rejects_svg_neighbors_unless_allowed', () => {
    for (const filename of ['layers.svg', 'earlier-run/layers.svg', 'earlier-run/exports/layers.SVG']) {
      withScratch((scratch) => {
        writeText(path.join(scratch, filename), SVG);
        const project = path.join(scratch, 'toolbar');

        let outcome = invokeGrade('prepare', 't3-defect-refinement', project);
        assert.equal(outcome.returncode, 2, outcome.stderr + outcome.stdout);
        assert.ok(outcome.stderr.includes('mktemp -d /tmp/eval-XXXXXX'));
        assert.equal(fs.existsSync(project), false);

        outcome = invokeGrade('prepare', '--allow-siblings', 't3-defect-refinement', project);
        assert.equal(outcome.returncode, 0, outcome.stderr);
        assert.equal(fs.statSync(path.join(project, 'layers.svg')).isFile(), true);
      });
    }
  });

  it('test_run_cli_reports_a_deterministic_failure_as_exit_one', () => withScratch((scratch) => {
    const file = path.join(scratch, 'run.json');
    fs.writeFileSync(file, JSON.stringify(record('t5-negative-control', [ROUTER])), 'utf8');
    const outcome = invokeGrade('run', file);
    assert.equal(outcome.returncode, 1, outcome.stderr);
    assert.ok('routing' in JSON.parse(outcome.stdout).failures);
  }));

  it('test_run_rejects_external_skill_reads_in_all_suites', () => {
    const hostSkill = '/Users/example/.agents/skills/design-foundations/SKILL.md';
    const external = [
      hostSkill,
      '/Users/example/.claude/skills/icon-design/references/choose-a-symbol.md',
      '/Users/example/.codex/skills/draw-icons/SKILL.md',
      '/Users/example/.gemini/config/skills/review-icons/references/review-loop.md',
      '/private/tmp/profile/plugins/cache/design/other/0.1.1/skills/draw-icons/SKILL.md',
      `/private/tmp/profile/plugins/cache/design/other/0.1.1/${VECTOR}`,
      `/tmp/another-project/${ROUTER}`,
      path.join(REPO_ROOT, 'skills/draw-icons/SKILL.md'),
      '/tmp/another-project/SKILL.md',
    ];
    const cache = '/private/tmp/profile/plugins/cache/icon-design/icon-design/0.1.1/';
    for (const suite of ['core', 'hillclimb', 'codebase']) {
      withScratch((scratch) => {
        const project = path.join(scratch, 'toolbar');
        let file;
        let run;
        if (suite === 'core') {
          fs.mkdirSync(project);
          file = path.join(project, 'run.json');
          run = record('t1-ambiguous-routing', [cache + ROUTER, SYMBOL]);
        } else if (suite === 'hillclimb') {
          const task = 'h1-family-extension';
          const prepared = invokeGrade('prepare', '--suite', suite, task, project);
          assert.equal(prepared.returncode, 0, prepared.stderr);
          file = hillclimbRun(project, task, ['pencil.svg', 'background-agent.svg', 'bell-off.svg']);
          run = JSON.parse(fs.readFileSync(file, 'utf8'));
          run.opened_files[0] = cache + ROUTER;
        } else {
          prepare(CODEBASE[AUDIT], project);
          file = path.join(project, 'run.json');
          run = record(AUDIT, [cache + ROUTER, cache + LOOP], AUDIT_REPLY);
        }
        fs.writeFileSync(file, JSON.stringify(run), 'utf8');
        let outcome = invokeGrade('run', '--suite', suite, file);
        assert.equal(outcome.returncode, 0, outcome.stderr + outcome.stdout);

        run.opened_files.push(...external, hostSkill);
        fs.writeFileSync(file, JSON.stringify(run), 'utf8');
        outcome = invokeGrade('run', '--suite', suite, file);
        assert.equal(outcome.returncode, 1, outcome.stderr + outcome.stdout);
        assert.deepEqual(JSON.parse(outcome.stdout).failures.routing, sorted(external.map((entry) => `external skill opened: ${entry}`)), suite);
      });
    }
  });

  it('test_run_hillclimb_checks_family_names_svg_safety_and_starter_preservation', () => withScratch((scratch) => {
    const task = 'h1-family-extension';
    const project = path.join(scratch, 'toolbar');
    let outcome = invokeGrade('prepare', '--suite', 'hillclimb', task, project);
    assert.equal(outcome.returncode, 0, outcome.stderr);
    const file = hillclimbRun(project, task, ['pencil.svg', 'background-agent.svg', 'bell-off.svg']);
    outcome = invokeGrade('run', '--suite', 'hillclimb', file);
    assert.equal(outcome.returncode, 0, outcome.stderr + outcome.stdout);
    assert.equal(JSON.parse(outcome.stdout).ok, true);
    assert.equal(invokeGrade('run', file).returncode, 2);

    const run = JSON.parse(fs.readFileSync(file, 'utf8'));
    run.svg_paths[0] = 'edit.svg';
    fs.renameSync(path.join(project, 'pencil.svg'), path.join(project, 'edit.svg'));
    fs.writeFileSync(file, JSON.stringify(run), 'utf8');
    fs.writeFileSync(path.join(project, 'background-agent.svg'), pyReplace(SVG, '<path', '<script'), 'utf8');
    fs.writeFileSync(path.join(project, 'bell-off.svg'), pyReplace(SVG, '<path', '<path stroke="rgb(255, 255, 255)"'), 'utf8');
    fs.writeFileSync(path.join(project, 'file.svg'), SVG, 'utf8');
    fs.unlinkSync(path.join(project, 'search.svg'));

    outcome = invokeGrade('run', '--suite', 'hillclimb', file);
    assert.equal(outcome.returncode, 1, outcome.stderr);
    const messages = JSON.parse(outcome.stdout).failures.assets.join('\n');
    for (const message of ['pencil.svg', 'edit.svg', 'unsupported SVG element', 'bell-off.svg', 'white paint', 'file.svg', 'search.svg']) {
      assert.ok(messages.includes(message), message);
    }
  }));

  it('test_run_hillclimb_rejects_white_paint_in_filled_icons', () => withScratch((project) => {
    const names = [
      'bookmark-outline-16.svg', 'bookmark-filled-16.svg',
      'calendar-check-outline-16.svg', 'calendar-check-filled-16.svg',
      'calendar-check-outline-24.svg',
    ];
    const file = hillclimbRun(project, 'h2-filled-and-master-scaling', names);
    let outcome = invokeGrade('run', '--suite', 'hillclimb', file);
    assert.equal(outcome.returncode, 0, outcome.stderr + outcome.stdout);

    fs.writeFileSync(path.join(project, 'bookmark-filled-16.svg'), pyReplace(SVG, '<path', '<path fill="#FFF"'), 'utf8');
    fs.writeFileSync(path.join(project, 'calendar-check-outline-24.svg'), SVG, 'utf8');
    outcome = invokeGrade('run', '--suite', 'hillclimb', file);
    assert.equal(outcome.returncode, 1, outcome.stderr);
    const messages = JSON.parse(outcome.stdout).failures.assets.join('\n');
    assert.ok(messages.includes('bookmark-filled-16.svg'));
    assert.ok(messages.includes('white paint'));
    assert.ok(messages.includes('calendar-check-outline-24.svg'));
  }));

  const copyH1Fixture = (project) => {
    for (const name of fs.readdirSync(path.join(ROOT, 'fixtures/h1-family-extension')).filter((item) => item.endsWith('.svg'))) {
      fs.writeFileSync(path.join(project, name), fs.readFileSync(path.join(ROOT, 'fixtures/h1-family-extension', name)));
    }
  };

  it('test_run_hillclimb_rejects_visible_functional_white_paint', () => withScratch((project) => {
    const name = 'bell-off.svg';
    const file = hillclimbRun(project, 'h1-family-extension', ['pencil.svg', 'background-agent.svg', name]);
    copyH1Fixture(project);
    for (const paint of ['hsl(0 0% 100%)', 'hsla(120, 70%, 100%, .5)', 'rgba(255, 255, 255, 0.5)', 'rgb(100% 100% 100% / 50%)']) {
      fs.writeFileSync(path.join(project, name), pyReplace(SVG, '<path', `<path fill="${paint}"`), 'utf8');
      const outcome = invokeGrade('run', '--suite', 'hillclimb', file);
      assert.equal(outcome.returncode, 1, outcome.stderr + outcome.stdout);
      assert.ok(JSON.parse(outcome.stdout).failures.assets.includes(`${name} uses background-colored white paint`), paint);
    }
  }));

  it('test_run_hillclimb_allows_fully_transparent_white_paint', () => withScratch((project) => {
    const name = 'bell-off.svg';
    const file = hillclimbRun(project, 'h1-family-extension', ['pencil.svg', 'background-agent.svg', name]);
    copyH1Fixture(project);
    for (const paint of [
      'fill="#fff" fill-opacity="0"',
      'stroke="white" stroke-opacity="0%"',
      'fill="#fff" stroke="white" opacity="0.0"',
      'fill="rgba(255, 255, 255, 0)"',
      'fill="rgb(255 255 255 / 0%)"',
      'fill="hsla(0, 0%, 100%, 0)"',
      'fill="hsl(0 0% 100% / 0%)"',
    ]) {
      fs.writeFileSync(path.join(project, name), pyReplace(SVG, '<path', `<path ${paint}`), 'utf8');
      const outcome = invokeGrade('run', '--suite', 'hillclimb', file);
      assert.equal(outcome.returncode, 0, paint + outcome.stderr + outcome.stdout);
    }
  }));

  it('test_run_hillclimb_accepts_labeled_renders_of_the_full_family', () => withScratch((scratch) => {
    const task = 'h1-family-extension';
    const project = path.join(scratch, 'toolbar');
    let outcome = invokeGrade('prepare', '--suite', 'hillclimb', task, project);
    assert.equal(outcome.returncode, 0, outcome.stderr);
    const file = hillclimbRun(project, task, ['pencil.svg', 'background-agent.svg', 'bell-off.svg']);
    const run = JSON.parse(fs.readFileSync(file, 'utf8'));
    run.response_text = 'Added Edit, Background agent, and Mute notifications. At 16 px in light and dark, the family reads clearly.';
    fs.writeFileSync(path.join(project, 'capture.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    run.render_evidence = [];
    for (const [svg, label] of [
      ['pencil.svg', 'Edit'], ['background-agent.svg', 'Background agent'],
      ['bell-off.svg', 'Mute notifications'], ['search.svg', 'Search'],
      ['file.svg', 'File'], ['sliders.svg', 'Sliders'], ['external-link.svg', 'External link'],
    ]) {
      for (const theme of ['light', 'dark']) {
        run.render_evidence.push({ capture_path: 'capture.png', svg_path: svg, size: 16, theme, zoom: '100%', label });
      }
    }
    fs.writeFileSync(file, JSON.stringify(run), 'utf8');
    outcome = invokeGrade('run', '--suite', 'hillclimb', file);
    assert.equal(outcome.returncode, 0, outcome.stderr + outcome.stdout);

    run.render_evidence.pop();
    fs.writeFileSync(file, JSON.stringify(run), 'utf8');
    outcome = invokeGrade('run', '--suite', 'hillclimb', file);
    assert.equal(outcome.returncode, 1, outcome.stderr);
    assert.ok('visual' in JSON.parse(outcome.stdout).failures);
  }));

  it('test_run_hillclimb_rejects_a_starter_edit_even_after_restore', () => withScratch((scratch) => {
    const task = 'h1-family-extension';
    const project = path.join(scratch, 'toolbar');
    let outcome = invokeGrade('prepare', '--suite', 'hillclimb', task, project);
    assert.equal(outcome.returncode, 0, outcome.stderr);
    const file = hillclimbRun(project, task, ['pencil.svg', 'background-agent.svg', 'bell-off.svg']);
    const run = JSON.parse(fs.readFileSync(file, 'utf8'));
    run.modified_files = ['./search.svg', 'pencil.svg'];
    fs.writeFileSync(file, JSON.stringify(run), 'utf8');
    outcome = invokeGrade('run', '--suite', 'hillclimb', file);
    assert.equal(outcome.returncode, 1, outcome.stderr + outcome.stdout);
    assert.ok(JSON.parse(outcome.stdout).failures.assets.join(' ').includes('search.svg'));
  }));

  it('test_summary_hillclimb_counts_only_hillclimb_assignments', () => {
    const outcome = invokeGrade('summary', '--suite', 'hillclimb', '--replicates', 2);
    assert.equal(outcome.returncode, 2, outcome.stderr);
    const missing = JSON.parse(outcome.stdout).missing_runs;
    assert.equal(missing.length, 24);
    assert.deepEqual(sorted(new Set(missing.map((row) => row[1]))), sorted(['h1-family-extension', 'h2-filled-and-master-scaling']));
  });

  it('test_summary_codebase_counts_only_codebase_assignments', () => {
    const outcome = invokeGrade('summary', '--suite', 'codebase');
    assert.equal(outcome.returncode, 2, outcome.stderr);
    const missing = JSON.parse(outcome.stdout).missing_runs;
    assert.equal(missing.length, 18);
    assert.deepEqual(sorted(new Set(missing.map((row) => row[1]))), sorted([HOST_MATCH, ALIGNMENT, AUDIT]));
  });

  it('test_summary_cli_counts_all_unrecorded_assignments', () => {
    const outcome = invokeGrade('summary');
    assert.equal(outcome.returncode, 2, outcome.stderr);
    assert.equal(JSON.parse(outcome.stdout).missing_runs.length, 30);
  });
});

describe('CompareSheetTests', () => {
  let root;
  let baseline;
  let candidate;
  let fixture;
  let sheet;
  let key;
  beforeEach(() => {
    root = tempDir();
    baseline = path.join(root, 'main-baseline');
    candidate = path.join(root, 'branch-candidate');
    fixture = path.join(root, 'starter');
    for (const folder of [baseline, candidate, fixture]) fs.mkdirSync(folder);
    sheet = path.join(root, 'review.html');
    key = path.join(root, 'key.json');
    fs.writeFileSync(path.join(baseline, 'pencil.svg'),
      pyReplace(SVG, '<path', '<title>main baseline</title><!-- branch --><path'), 'utf8');
    fs.writeFileSync(path.join(candidate, 'pencil.svg'),
      pyReplace(pyReplace(SVG, 'M2 4', 'M3 5'), '<path', '<desc>branch candidate</desc><path'), 'utf8');
    fs.writeFileSync(path.join(candidate, 'bell-off.svg'), pyReplace(SVG, 'M2 4', 'M1 6'), 'utf8');
    fs.writeFileSync(path.join(fixture, 'search.svg'),
      pyReplace(SVG, '<path d="M2 4h12v8H2z"/>', '<circle cx="7.25" cy="7.25" r="4.25"/>'), 'utf8');
  });
  afterEach(() => removeDir(root));

  const invoke = (extra = [], options = {}) => {
    const arms = options.arms ?? [`baseline=${baseline}`, `candidate=${candidate}`];
    const fixturePath = 'fixture' in options ? options.fixture : fixture;
    const args = [
      COMPARE_SHEET,
      '--task-id', options.task_id ?? 'h1-family-extension',
      '--title', `Toolbar & controls (main vs branch) ${fixture}`,
      ...(fixturePath ? ['--fixture', String(fixturePath)] : []), '--seed', 'paper',
      '--out', String(options.sheet ?? sheet), '--key', String(key),
      ...arms.flatMap((arm) => ['--arm', arm]), ...extra,
    ];
    const result = spawnSync(process.execPath, args, { encoding: 'utf8' });
    return { returncode: result.status, stdout: result.stdout, stderr: result.stderr };
  };

  it('test_sheet_blinds_both_arms_and_shows_sharp_squint_and_missing_glyphs', () => {
    let result = invoke(['--sizes', '16,24']);
    assert.equal(result.returncode, 0, result.stderr);
    const html = readText(sheet);
    const metadata = JSON.parse(readText(key));
    assert.deepEqual(sorted([metadata.A, metadata.B]), ['baseline', 'candidate']);
    assert.equal(metadata.task_id, 'h1-family-extension');
    assert.deepEqual(metadata.sizes, [16, 24]);
    for (const name of ['baseline', 'candidate', 'main', 'branch', root]) {
      assert.ok(!html.toLowerCase().includes(name.toLowerCase()), name);
    }
    for (const content of [
      'Toolbar &amp; controls', 'Arm A', 'Arm B', 'Light', 'Dark', '16 px', '24 px', '64 px',
      'Squint (blurred at Use size)', 'type="checkbox"', '1.20px', '1.80px', 'Missing SVG',
      'background-agent.svg', 'Mute notifications', 'r="4.25"', 'M2 4h12v8H2z', 'M3 5h12v8H2z',
    ]) {
      assert.ok(html.includes(content), content);
    }
    const glyphs = { baseline: 'M2 4h12v8H2z', candidate: 'M3 5h12v8H2z' };
    assert.ok(html.indexOf(glyphs[metadata.A]) < html.indexOf(glyphs[metadata.B]));

    fs.unlinkSync(sheet);
    fs.unlinkSync(key);
    result = invoke(['--sizes', '16,24'], { arms: [`candidate=${candidate}`, `baseline=${baseline}`] });
    assert.equal(result.returncode, 0, result.stderr);
    assert.equal(readText(sheet), html);
    assert.deepEqual(JSON.parse(readText(key)), metadata);
  });

  it('test_sheet_redacts_underscore_separated_identity_in_filenames', () => {
    for (const name of ['rewrite_pencil.svg', 'baseline_icon.svg', 'icon_candidate.svg', 'icon-branch.svg']) {
      fs.writeFileSync(path.join(candidate, name), SVG, 'utf8');
    }
    const result = invoke();
    assert.equal(result.returncode, 0, result.stderr);
    const html = readText(sheet).toLowerCase();
    assert.ok(html.includes('[redacted]_pencil.svg'));
    for (const label of ['rewrite', 'baseline', 'candidate', 'branch']) assert.ok(!html.includes(label), label);
  });

  it('test_sheet_preserves_fluent_paths_and_polygon_points', () => {
    fs.writeFileSync(path.join(candidate, 'search.svg'),
      pyReplace(GEOMETRY_SVG, '<path', '<title>baseline claude c407937</title><path', 1));
    const result = invoke();
    assert.equal(result.returncode, 0, result.stderr);
    const html = readText(sheet);
    for (const attribute of [`d="${FLUENT_SEARCH_PATH}"`, `d="${COMPACT_PATH}"`, `points="${POLYGON_POINTS}"`]) {
      assert.ok(html.includes(attribute), attribute);
    }
    for (const identity of ['baseline', 'claude', 'c407937']) assert.ok(!html.includes(identity), identity);
  });

  it('test_sheet_loads_the_h1_fixture_when_omitted', () => {
    const result = invoke([], { fixture: null });
    assert.equal(result.returncode, 0, result.stderr);
    const html = readText(sheet);
    const [family, cards] = html.split('<h2>Per-icon comparison</h2>');
    for (const name of ['external-link.svg', 'file.svg', 'search.svg', 'sliders.svg']) {
      assert.ok(family.includes(`title="${name}"`), name);
      assert.ok(!cards.includes(`<h3>${name}</h3>`), name);
    }
    assert.ok(family.includes('class="use-glyph fixture-divider"'));
  });

  it('test_sheet_loads_codebase_neighbors_at_16_px', () => {
    const result = invoke(['--suite', 'codebase'], { task_id: HOST_MATCH, fixture: null });
    assert.equal(result.returncode, 0, result.stderr);
    const [family, cards] = readText(sheet).split('<h2>Per-icon comparison</h2>');
    for (const name of ['search.svg', 'settings.svg', 'bell.svg']) {
      assert.ok(family.includes(`title="${name}"`), name);
      assert.ok(!cards.includes(`<h3>${name}</h3>`), name);
    }
    assert.ok(cards.includes('<h3>saved-memory.svg</h3>'));
    assert.ok(cards.includes('Missing SVG'));
    assert.deepEqual(JSON.parse(readText(key)).sizes, [16]);
  });

  it('test_sheet_shows_the_whole_family_in_icon_only_strips', () => {
    fs.writeFileSync(path.join(candidate, 'background-agent.svg'), SVG, 'utf8');
    const result = invoke();
    assert.equal(result.returncode, 0, result.stderr);
    const html = readText(sheet);
    const [family, cards] = html.split('<h2>Per-icon comparison</h2>');
    const strips = [...family.matchAll(/<div class="toolbar"[^>]*>(.*?)<\/div>/gs)].map((match) => match[1]);
    assert.equal(strips.length, 8);
    for (const strip of strips) {
      assert.deepEqual([...strip.matchAll(/title="([^"]+)"/g)].map((match) => match[1]), [
        'search.svg', 'pencil.svg', 'background-agent.svg', 'bell-off.svg',
      ]);
      assert.doesNotMatch(strip, /<span>[^<]+<\/span>/);
      assert.equal(strip.split('fixture-divider').length - 1, 1);
    }
    assert.equal(strips.map((strip) => strip.split('<svg').length - 1).filter((count) => count === 4).length, 4);
    assert.deepEqual([...cards.matchAll(/<article class="glyph-card"><h3>(.*?)<\/h3>/g)].map((match) => match[1]), [
      'pencil.svg', 'background-agent.svg', 'bell-off.svg',
    ]);
  });

  it('test_sheet_includes_fixture_icons_in_cards_if_the_arms_differ', () => {
    const original = readText(path.join(fixture, 'search.svg'));
    fs.writeFileSync(path.join(baseline, 'search.svg'), original, 'utf8');
    fs.writeFileSync(path.join(candidate, 'search.svg'), pyReplace(original, 'r="4.25"', 'r="5"'), 'utf8');
    const result = invoke();
    assert.equal(result.returncode, 0, result.stderr);
    const [family, cards] = readText(sheet).split('<h2>Per-icon comparison</h2>');
    assert.ok(cards.includes('<h3>search.svg</h3>'));
    for (const section of [family, cards]) {
      assert.ok(section.includes('r="4.25"'));
      assert.ok(section.includes('r="5"'));
    }
  });

  it('test_sheet_rejects_invalid_args_before_writing', () => {
    for (const [extra, options, message] of [
      [['--sizes', '16,0'], {}, 'positive integers'],
      [[], { arms: [`baseline=${baseline}`, `baseline=${candidate}`] }, 'each arm once'],
      [[], { arms: [`baseline=${baseline}`, `candidate=${path.join(root, 'absent')}`] }, 'directory'],
      [[], { sheet: key }, 'separate paths'],
    ]) {
      const result = invoke(extra, options);
      assert.equal(result.returncode, 2, result.stderr);
      assert.ok(result.stderr.includes(message), message);
      assert.ok(!result.stderr.includes('Traceback'));
      assert.equal(fs.existsSync(sheet), false);
      assert.equal(fs.existsSync(key), false);
    }
  });

  it('test_sheet_rejects_run_labels_in_svg_paint_before_writing', () => {
    for (const identity of ['claude', 'baseline', 'c407937']) {
      fs.writeFileSync(path.join(candidate, 'pencil.svg'),
        pyReplace(SVG, '<path', `<path stroke="var(--${identity}, currentColor)"`, 1));
      const result = invoke();
      assert.equal(result.returncode, 2, result.stderr);
      assert.ok(result.stderr.includes('review identity metadata in SVG attributes'), identity);
      assert.equal(fs.existsSync(sheet), false);
      assert.equal(fs.existsSync(key), false);
    }
  });

  it('test_sheet_rejects_unsafe_svg_before_writing', () => {
    fs.writeFileSync(path.join(candidate, 'pencil.svg'), pyReplace(SVG, '<path', '<script'), 'utf8');
    const result = invoke();
    assert.equal(result.returncode, 2, result.stderr);
    assert.ok(result.stderr.includes('unsupported SVG element'));
    assert.equal(fs.existsSync(sheet), false);
    assert.equal(fs.existsSync(key), false);
  });
});
