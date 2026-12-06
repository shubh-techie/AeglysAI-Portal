/** Build a throwaway archive with synthetic, non-person photos and publication canaries.
 * Run directly to retain its dist for the local browser harness.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function buildArchiveFixture() {
  const work = resolve('.community-drafts/postevent');
  mkdirSync(work, { recursive: true });
  const root = mkdtempSync(join(work, 'fixture-'));
  try {
    cpSync('src', join(root, 'src'), { recursive: true });
    for (const file of ['package.json', 'astro.config.mjs', 'tsconfig.json']) cpSync(file, join(root, file));
    for (const dir of ['node_modules', 'scripts', 'public']) symlinkSync(resolve(dir), join(root, dir), 'dir');
    const photosDir = join(root, 'src/assets/hackathons/aegython-2026');
    mkdirSync(photosDir, { recursive: true });
    for (const name of ['shape-a.png', 'shape-b.png']) cpSync('public/brand/icons/icon-mark.png', join(photosDir, name));
    const photo = (filename, order, caption, publicationApproved = true) => ({
      filename, order, caption, alt: caption, credit: 'Fixture geometry', publicationApproved,
    });
    const first = photo('shape-a.png', 1, 'Fixture shape A');
    const second = photo('shape-b.png', 2, 'Fixture shape B');
    const pending = photo('not-bundled.png', 0, 'PRIVATE_PHOTO_CANARY', false);
    const result = {
      placement: 'Fixture placement', team: 'Fixture team', project: 'Fixture project',
      challenge: 'Fixture challenge', summary: 'Synthetic testing only',
      projectUrl: 'https://example.org/fixture-project', photo: pending, publicationApproved: true,
    };
    const article = {
      title: 'Fixture coverage', publisher: 'Fixture publisher', publishedOn: '2026-11-29',
      url: 'https://example.org/fixture-coverage', description: 'Synthetic coverage only', publicationApproved: true,
    };
    const source = join(root, 'src/data/aegython2026.ts');
    const declarations = {
      photos: [second, pending, first],
      results: [result, { ...result, project: 'PRIVATE_RESULT_CANARY', publicationApproved: false }],
      articles: [article],
      linkedinHighlights: [{ ...article, title: 'PRIVATE_COVERAGE_CANARY', publicationApproved: false }],
    };
    let content = readFileSync(source, 'utf8');
    for (const [name, values] of Object.entries(declarations)) {
      const declaration = new RegExp(`(const ${name}: \\w+\\[\\] = )\\[\\];`);
      if (!declaration.test(content)) throw Error(`Missing fixture insertion point: ${name}`);
      content = content.replace(declaration, (_, prefix) => prefix + JSON.stringify(values) + ';');
    }
    writeFileSync(source, content);
    const build = spawnSync(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build'], {
      cwd: root, encoding: 'utf8', timeout: 30_000, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    });
    if (build.status !== 0) throw Error(build.error?.message ?? build.stdout + build.stderr);
    return root;
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(join(buildArchiveFixture(), 'dist'));
}
