// Rebuilds Skills.docx (in the editing folder) from every SKILL.md in skills/.
// Run after ANY skill is added, changed, merged or removed:  node tools\skills_doc\build_skills_doc.js
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, BorderStyle, LevelFormat,
} = require('docx');

const SKILLS = path.join(__dirname, '..', '..', 'skills');
const OUT = path.join(__dirname, '..', '..', 'Skills.docx');

// Plain-language descriptions shown in the document (the SKILL.md descriptions are written for Claude).
// A skill not listed here falls back to its own description, so new skills still appear.
const FRIENDLY = {
  'explainer-videos': 'Turns a talking-head clip into an explainer video in the black-and-white stick-figure whiteboard style: expressive stick figures (explaining, hand on chin, an "aha!" bulb bubble) that blink, breathe, move their mouths and pop speech bubbles, on white boards over the top half with the speaker below, plus captions with orange keywords. Storyboard before any render.',
  'ads': 'Turns a talking-head clip into a 9:16 promotional ad reel: testimonials-style editing with lots of full-frame B-roll (each shot unique, cuts on exact frames), white-box captions with black text and orange keywords (auto-corrected first), a whiteboard only where a point needs explaining (sliding down from the top while the speaker moves into the bottom half), and a full-screen hand-drawn "Register Now" button at the end. Logo at 70%, music and voice levels as set in the editor.',
  'alumni-stories': 'Turns a one-person "Alumni Stories" clip (someone talking to camera about an alumnus) into a 9:16 Instagram reel: blackboard animation (black background, thin white lines, orange only on the key point) over the top half, the user\'s B-roll full frame on black with rounded corners, auto captions with a spelling review, the 18 logo top-right, storyboard before any render.',
  'testimonials': 'Turns a two-person testimonial / founder chat into a 9:16 Instagram reel: camera stays on whoever is speaking (sometimes both, slide with slight blur only between left and right), full-frame B-roll on program-experience lines, a whiteboard that jump-cuts in over the top half only for the startup and the roadmap, black-box captions with yellow keywords inside the Instagram safe zone (lower only while a whiteboard is on), jump cuts out of every whiteboard, flicker-free B-roll that starts on the line it shows, laughs and reactions kept, the 18 logo top-right at 70% and low background music.',
  'paper-animation': 'Makes 1-minute Telugu kids\' moral-story videos in the paper cut-out style of the balloon video: script, a voice for each character, stop-motion paper animation timed from the voice lines, a cloud flashback transition, no burned-in captions, music and sound effects that match the mood (problem sounds only when things go wrong, bright chimes when they get better), and a FOLLOW NOW end card. Storyboard before any render.',
  'editor-setup':'Sets up the Video Editor on a new PC: installs everything with setup.ps1, checks the Claude sign-in and the AWS cloud-render key in .env, brand assets, starts the bridge and checks the Work app connects.',
  'long-form-whiteboard-animation': 'The main editing skill, used for every video in the editing folder. It merges every skill used in past edits into one file, in 9 parts.',
  'telugu-captions': 'Word-by-word captions for Telugu (Tenglish) videos. Your script is the caption text; ElevenLabs Scribe gives only the timing. Not used in any edit yet.',
  'resolve-handoff': 'Exports the cut, subtitles and a transparent graphics layer so an edit can be finished in DaVinci Resolve (free edition). Not used in any edit yet.',
  'remotion-best-practices': 'Remotion (official): the starting point that routes to the other Remotion skills.',
  'remotion-captions': 'Remotion (official): transcribing, displaying and animating captions.',
  'remotion-create': 'Remotion (official): creating a new Remotion video project.',
  'remotion-docs': 'Remotion (official): searching the Remotion documentation.',
  'remotion-interactivity': 'Remotion (official): structuring Remotion markup for interactivity.',
  'remotion-maps': 'Remotion (official): map animations.',
  'remotion-markup': 'Remotion (official): content, animation and effects best practices (transitions, audio, timing, fonts, captions and more).',
  'remotion-multimedia': 'Remotion (official): reading video and audio files (duration, dimensions) with Mediabunny.',
  'remotion-render': 'Remotion (official): exporting a Remotion video, including transparent video.',
  'remotion-saas': 'Remotion (official): building an app around Remotion. Not used for editing.',
  'remotion-studio': 'Remotion (official): previewing a video in Remotion Studio.',
  'remotion-upgrade': 'Remotion (official): upgrading Remotion and its packages.',
};
// Parts of the merged skill: name -> one-line summary (shown as bullets under its description)
const PART_SUMMARY = {
  'Part 1': 'intake questions, the pipeline (plan, storyboard first, preview, final), rules, and what was learned on each past video',
  'Part 2': 'cutting pauses, fillers and false starts from raw footage',
  'Part 3': 'storyboard sheet (one frame every 5 s) sent for approval before any render or export',
  'Part 4': '18startup colours, logos, spelling and website look',
  'Part 5': 'white cards and labels instead of brand yellow',
  'Part 6': 'the colour grade approved on 18s Canvas',
  'Part 7': 'Lato font, B-roll, the allowed transitions and sound effects',
  'Part 8': 'hand-drawn whiteboard scenes, characters and illustrations',
  'Part 9': 'the Ankur Warikoo reference style, used only when asked',
};

function readSkill(dir) {
  const f = path.join(SKILLS, dir, 'SKILL.md');
  if (!fs.existsSync(f)) return null;
  const s = fs.readFileSync(f, 'utf8');
  const fm = (s.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const name = ((fm.match(/^name:\s*(.+)$/m) || [])[1] || dir).trim();
  let desc = ((fm.match(/^description:\s*(.+)$/m) || [])[1] || '').trim().replace(/^"|"$/g, '');
  const title = ((s.match(/^# (.+)$/m) || [])[1] || '').trim();
  const parts = [...s.matchAll(/^## (Part \d+) - (.+)$/gm)].map((m) => ({id: m[1], title: m[2]}));
  return {dir, name, title, desc, parts};
}

const skills = fs.readdirSync(SKILLS, {withFileTypes: true}).filter((d) => d.isDirectory()).map((d) => readSkill(d.name)).filter(Boolean);
// order: the main skill, other custom skills, then the official Remotion ones
const rank = (k) => (k.name === 'long-form-whiteboard-animation' ? 0 : k.name.startsWith('remotion-') ? 2 : 1);
skills.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));

const FONT = 'Lato';
const PAGE = {width: 11906, height: 16838}; // A4
const MARGIN = 1134; // 2 cm
const TABLE_W = PAGE.width - 2 * MARGIN; // 9638
const COL1 = 3000, COL2 = TABLE_W - COL1;
const border = {style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF'};
const borders = {top: border, bottom: border, left: border, right: border};
const cellMargins = {top: 100, bottom: 100, left: 140, right: 140};

const p = (text, opts = {}) => new Paragraph({spacing: {after: 60}, ...opts.para, children: [new TextRun({text, font: FONT, size: 20, ...opts.run})]});

function headerRow() {
  const cell = (text, w) => new TableCell({
    width: {size: w, type: WidthType.DXA}, borders, margins: cellMargins,
    shading: {fill: 'F37335', type: ShadingType.CLEAR, color: 'auto'},
    children: [p(text, {run: {bold: true, color: 'FFFFFF', size: 22}})],
  });
  return new TableRow({tableHeader: true, children: [cell('Skill', COL1), cell('Description', COL2)]});
}

function skillRow(k, i) {
  const fill = i % 2 ? 'FFFBE0' : 'FFFFFF';
  const left = [p(k.title && k.name === 'long-form-whiteboard-animation' ? k.title : k.name, {run: {bold: true}})];
  if (k.name === 'long-form-whiteboard-animation') left.push(p(k.name, {run: {size: 17, color: '494949'}}));
  const right = [p(FRIENDLY[k.name] || k.desc)];
  for (const part of k.parts) {
    right.push(new Paragraph({numbering: {reference: 'bullets', level: 0}, spacing: {after: 30}, children: [
      new TextRun({text: `${part.id} - ${part.title.replace(/\s*\(.*\)$/, '')}: `, font: FONT, size: 19, bold: true}),
      new TextRun({text: PART_SUMMARY[part.id] || '', font: FONT, size: 19}),
    ]}));
  }
  const cell = (children, w) => new TableCell({width: {size: w, type: WidthType.DXA}, borders, margins: cellMargins, shading: {fill, type: ShadingType.CLEAR, color: 'auto'}, children});
  return new TableRow({cantSplit: false, children: [cell(left, COL1), cell(right, COL2)]});
}

const today = new Date().toISOString().slice(0, 10);
const doc = new Document({
  styles: {
    default: {document: {run: {font: FONT, size: 20}}},
    paragraphStyles: [
      {id: 'Title', name: 'Title', basedOn: 'Normal', run: {font: FONT, size: 40, bold: true, color: '171717'}, paragraph: {spacing: {before: 0, after: 80}, keepNext: true}},
    ],
  },
  numbering: {config: [{reference: 'bullets', levels: [{level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: {paragraph: {indent: {left: 360, hanging: 240}}}}]}]},
  sections: [{
    properties: {page: {size: PAGE, margin: {top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN}}},
    children: [
      new Paragraph({heading: HeadingLevel.TITLE, children: [new TextRun({text: 'Video editing skills', font: FONT, size: 40, bold: true})]}),
      p(`Every skill installed for editing in D:\\Editing (${skills.length} skills). Last updated ${today}.`, {run: {color: '494949'}, para: {spacing: {after: 240}}}),
      new Table({width: {size: TABLE_W, type: WidthType.DXA}, columnWidths: [COL1, COL2], rows: [headerRow(), ...skills.map(skillRow)]}),
    ],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log(`wrote ${OUT} (${skills.length} skills)`);
});
