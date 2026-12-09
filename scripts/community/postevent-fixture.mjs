/** Build a throwaway archive with synthetic, non-person photos and publication canaries.
 * Run directly to retain its dist for the local browser harness.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { pathToFileURL } from 'node:url';

export async function buildArchiveFixture({ keepWinners = false, emptyPhotos = false, judges = false } = {}) {
  const work = resolve('.community-drafts/postevent');
  mkdirSync(work, { recursive: true });
  const root = mkdtempSync(join(work, 'fixture-'));
  try {
    cpSync('src', join(root, 'src'), { recursive: true });
    for (const file of ['package.json', 'astro.config.mjs', 'tsconfig.json']) cpSync(file, join(root, file));
    for (const dir of ['node_modules', 'scripts', 'public']) symlinkSync(resolve(dir), join(root, dir), 'dir');
    const photosDir = join(root, 'src/assets/hackathons/aegython-2026');
    mkdirSync(photosDir, { recursive: true });
    const colors = ['#147d92', '#6154ab', '#ab682e', '#285689', '#42785c'];
    const approved = await Promise.all(colors.map(async (color, i) => {
      const letter = String.fromCharCode(65 + i);
      const id = 'shape-' + letter.toLowerCase();
      const filename = id + '.png';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500">
        <rect width="800" height="500" fill="${color}"/>
        <circle cx="400" cy="225" r="135" fill="#ffffff" opacity=".32"/>
        <text x="400" y="270" font-size="128" font-family="sans-serif" fill="#fff" text-anchor="middle">${letter}</text>
        <text x="400" y="450" font-size="32" font-family="sans-serif" fill="#fff" text-anchor="middle">SYNTHETIC QA IMAGE</text>
      </svg>`;
      await sharp(Buffer.from(svg)).png().toFile(join(photosDir, filename));
      return { id, filename, order: i + 1, caption: 'Fixture shape ' + letter,
        alt: 'Synthetic slide with letter ' + letter, publicationApproved: true,
        category: i < 2 ? 'Grand Finale' : 'Community Moments',
        ...(i === 0 ? { credit: 'Fixture geometry' } : {}) };
    }));
    // Both exist on disk: one is explicitly withheld and one is not registered.
    for (const filename of ['not-bundled.png', 'unregistered-photo.png']) {
      await sharp({ create: { width: 17, height: 13, channels: 3, background: '#a43b57' } })
        .png().toFile(join(photosDir, filename));
    }
    const pending = { id: 'pending', filename: 'not-bundled.png', order: 0,
      caption: 'PRIVATE_PHOTO_CANARY', publicationApproved: false };
    const result = {
      id: 'fixture-team', placement: 1, team: 'Fixture team', project: 'Fixture project',
      challenge: 'Fixture challenge',
      projectUrl: 'https://example.org/fixture-project', photo: pending, publicationApproved: true,
    };
    const article = {
      id: 'fixture-coverage', order: 1, language: 'en', mediaType: 'online', reproductionApproved: false,
      image: { filename: 'unregistered-photo.png', alt: 'Fixture image', caption: 'Fixture image', order: 1, publicationApproved: true },
      title: 'Fixture coverage', publisher: 'Fixture publisher', publishedOn: '2026-11-29',
      url: 'https://example.org/fixture-coverage', description: 'Synthetic coverage only', publicationApproved: true,
    };
    const source = join(root, 'src/data/aegython2026.ts');
    const declarations = {
      ...(judges && { verifiedEventRoles: [...Array.from({length: 11}, (_, i) => ({ recordId: `qa-judge-${i+1}`, role: "Judge" })), {recordId:"qa-pending",role:"Judge"}, {recordId:"qa-other-event",role:"Judge"}] }),
      photos: emptyPhotos ? [pending] : [pending, ...approved.toReversed()],
      ...(!keepWinners && { results: [result, { ...result, project: 'PRIVATE_RESULT_CANARY', publicationApproved: false }] }),
      articles: [article],
      linkedinHighlights: [{ ...article, title: 'PRIVATE_COVERAGE_CANARY', publicationApproved: false }],
    };
    let content = readFileSync(source, 'utf8');
    for (const [name, values] of Object.entries(declarations)) {
      const declaration = new RegExp(`(const ${name}: \\w+\\[\\] = )\\[[\\s\\S]*?\\];`);
      if (!declaration.test(content)) throw Error(`Missing fixture insertion point: ${name}`);
      content = content.replace(declaration, (_, prefix) => prefix + JSON.stringify(values) + ';');
    }
    writeFileSync(source, content);
    if (judges) {
      // Test-only data enters the normal existing publicShowcase projection. No real people data.
      const source = join(root, 'src/data/eventShowcase.ts');
      const text = readFileSync(source, 'utf8');
      const approvals = { content: true, organizer: true, publicDisplayConsent: true, branding: true };
      const judgeFixture = {
        events: [{id:"aegython-2026",title:"AEGYTHON 2026",timezone:null}, {id:"other-event",title:"Fixture other event",timezone:null}],
        people: [], records: [],
      };
      for (const [i,key] of [...Array.from({length:11},(_,i)=>[i+1,`judge-${i+1}`]), [12,"pending"], [13,"invited"], [14,"other-event"]]) {
        judgeFixture.people.push({
          id:`qa-person-${i}`, name:i<=11?`Fictional Judge ${i}`:i===13?"Fixture invited listing":`PRIVATE_JUDGE_CANARY_${i}`,
          designation:"Fixture reviewer", organization:"Synthetic Institute", affiliationVerified:true,
          confirmed:i!==12, approvals,
          ...(i===1 ? { image:{path:"/images/aeglysai-social.png",alt:"Synthetic QA brand artwork"},linkedin:"https://www.linkedin.com/in/example/" } : {}),
        });
        judgeFixture.records.push({id:`qa-${key}`, personId:`qa-person-${i}`, category:"Judge",
          eventId:i===14?"other-event":"aegython-2026", approvedCopy:"Fixture role", approvals,
          status:i===12?"Draft":"Published", visibility:{public:i!==12,suppressed:false} });
      }
      const start = text.indexOf('export const eventShowcase = showcaseSchema.parse(');
      const end = text.indexOf('\nfunction approvedPerson',start);
      if (start < 0 || end < 0) throw Error('Missing synthetic judges fixture insertion point');
      writeFileSync(source,text.slice(0,start)+`export const eventShowcase = showcaseSchema.parse(${JSON.stringify(judgeFixture)});\n`+text.slice(end));
    }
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
  console.log(join(await buildArchiveFixture({ keepWinners: true, judges: process.argv.includes("--judges") }), 'dist'));
}
