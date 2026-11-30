'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const [sourceArg, outputArg, mode] = process.argv.slice(2);
if (!sourceArg || !outputArg || (mode && mode !== '--training-only')) {
  throw Error('Usage: node scripts/build-hosted-practice.js <cet6-practice> <output> [--training-only]');
}
const trainingOnly = mode === '--training-only';
const source = path.resolve(sourceArg);
const output = path.resolve(outputArg);
if (fs.existsSync(output)) throw Error('请选择一个新的输出目录');
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'moci-practice-'));

try {
  for (const name of ['src', 'index.html', 'vite.config.ts', 'package.json', 'tsconfig.json']) {
    fs.cpSync(path.join(source, name), path.join(stage, name), { recursive: true });
  }
  fs.symlinkSync(path.join(source, 'node_modules'), path.join(stage, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');

  if (trainingOnly) {
    const main = path.join(stage, 'src/main.tsx');
    const source = fs.readFileSync(main, 'utf8');
    const loader = "workspace==='cinema' ? await import('./components/CinemaApp') : await import('./App')";
    if (!source.includes(loader)) throw Error('训练入口结构变化，请检查这次发布范围');
    fs.writeFileSync(main, source.replace(loader, "await import('./App')")
      .replace('isHostedPractice, workspaceFromSearch', 'isHostedPractice')
      .replace('const workspace=workspaceFromSearch(window.location.search);', '')
      .replace("classList.toggle('cet-web-practice', workspace === 'practice')", "classList.add('cet-web-practice')")
      .replace("workspace==='cinema' ? '墨词 · 电影院' : '墨词 · 英语训练'", "'墨词 · 英语训练'"));
    const nav = path.join(stage, 'src/components/WordMasterNav.tsx');
    fs.writeFileSync(nav, fs.readFileSync(nav, 'utf8').replace(/^.*href="\/#\/cinema".*\n/m, ''));
  }

  if (!trainingOnly) {
  const library = path.join(stage, 'src/components/CinemaLibrary.tsx');
  const cinema = fs.readFileSync(library, 'utf8');
  if (!cinema.includes('<DesktopCinemaDownloads ')) throw Error('电影院源码结构变化，请检查商业版的桌面功能过滤');
  fs.writeFileSync(library, cinema
    .replace(/^.*import DesktopCinemaDownloads.*\r?\n/m, '')
    .replace(/<DesktopCinemaDownloads [^\n]*?\/>/, '')
    .replace('磁力影片保存在墨词数据目录。体验片使用浏览器存储，清理网站数据时会被移除。', '体验片使用浏览器存储，清理网站数据时会被移除。'));

  const download = path.join(stage, 'src/utils/filmDownloads.ts');
  const downloadSource = fs.readFileSync(download, 'utf8');
  const storagePath = ".getDirectoryHandle('moci-films',{create:true})";
  if (!downloadSource.includes(storagePath)) throw Error('电影院下载目录结构变化，请检查账号隔离');
  fs.writeFileSync(download, downloadSource.replace(storagePath, ".getDirectoryHandle('moci-films-' + (window as Window & {mociAccount?: {id: string}}).mociAccount?.id,{create:true})"));

  }

  const publicDir = path.join(stage, 'public');
  const examBundle = path.join(stage, 'exam-media.cjs');
  const { buildSync } = require(require.resolve('esbuild', { paths: [source] }));
  buildSync({
    entryPoints: [path.join(stage, 'src/data/exams/index.ts')],
    outfile: examBundle,
    platform: 'node',
    bundle: true,
  });
  const { exams } = require(examBundle);
  const media = new Set(exams.flatMap(exam => [
    exam.audioUrl,
    ...exam.sections.flatMap(section => [
      section.writingImageUrl,
      ...((section.listeningParts || []).map(part => part.audioUrl)),
    ]),
  ]).filter(Boolean));
  for (const url of media) {
    const file = url.replace(/^\.?\//, '');
    if (file.includes('\\') || file.includes(':') || file.split('/').includes('..')) throw Error(`不支持的试卷资源地址 ${url}`);
    const target = path.join(publicDir, file);
    const original = path.join(source, 'public', file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(original, target);
  }
  if (!trainingOnly) {
  fs.mkdirSync(path.join(publicDir, 'cinema'));
  for (const name of ['first-light-v1.mocifilm', 'first-light-poster.svg', 'first-light-source.txt']) {
    fs.copyFileSync(path.join(source, 'public/cinema', name), path.join(publicDir, 'cinema', name));
  }
  const film = {
    id: 'first-light-v1', title: '微光 · 三句英语', duration: '双语短片',
    description: '用三句英语听一段简短的故事。含中英字幕，可逐句回听。',
    bytes: fs.statSync(path.join(publicDir, 'cinema/first-light-v1.mocifilm')).size,
    url: './first-light-v1.mocifilm', poster: './first-light-poster.svg',
    source: { name: '墨词原创体验片', license: '项目原创演示', url: './first-light-source.txt' }
  };
  fs.writeFileSync(path.join(publicDir, 'cinema/catalog.json'), JSON.stringify({ version: 1, films: [film] }));
  }
  execFileSync(process.execPath, [path.join(source, 'node_modules/vite/bin/vite.js'), 'build', '--base=/practice/', '--outDir', output], { cwd: stage, stdio: 'inherit' });
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
