import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash, webcrypto } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import vm from 'node:vm';
import esbuild from 'esbuild';
import { shareRemoteFixture } from './share-remote-fixture.mjs';

const initialState = { version: 1, notes: {}, files: ['index.html', 'publish-state.json'] };
const remote = shareRemoteFixture({ 'index.html': 'old reader', 'publish-state.json': JSON.stringify(initialState), 'README.md': 'keep', 'private-note.md': 'never downloaded' });
const requestUrl = async args => {
  assert.equal(args.headers.Authorization, 'Bearer fixture-token');
  return { status: 200, json: await remote.request(new URL(args.url).pathname, args.method, args.body ? JSON.parse(args.body) : undefined), headers: {} };
};
const obsidian = { requestUrl };
const bundle = await esbuild.build({ entryPoints: ['src/features/share/apiRepository.ts'], bundle: true, write: false, platform: 'node', format: 'cjs', external: ['obsidian'] });
const context = vm.createContext({ module: { exports: {} }, require: () => obsidian, crypto: webcrypto, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, atob, btoa, setTimeout, clearTimeout, console }); context.window = context;
vm.runInContext(bundle.outputFiles[0].text, context);
const { ApiShareRepository, FallbackShareRepository, canFallbackToApi } = context.module.exports;
const cliTimeouts = [];
const sizeCheck = new FallbackShareRepository({ sync: { exec: async (...args) => { cliTimeouts.push(args[4]); return '{}'; } } },
  { owner: 'test', repo: 'public', branch: 'main' }, 'fixture-token');
const blobArgs = ['repos/test/public/git/blobs', '--method', 'POST', '--input', '-'];
await sizeCheck.api(blobArgs, JSON.stringify({ content: 'AA==' }));
await sizeCheck.api(blobArgs, JSON.stringify({ content: 'A'.repeat(7_270_532) }));
await sizeCheck.api(['repos/test/public/git/refs/heads/main', '--method', 'PATCH', '--input', '-'], '{}');
assert.equal(cliTimeouts[0], 120_000, 'small blobs use the standard timeout');
assert(cliTimeouts[1] >= 480_000, 'the default site template has time to upload on a slow connection');
assert.equal(cliTimeouts[2], 120_000, 'the branch update keeps its standard timeout');
// No vault adapter, CLI, main sync engine, or prior baseline is needed.
const create = () => new ApiShareRepository({}, { owner: 'test', repo: 'public', branch: 'main' }, 'fixture-token');
let repo = create(); await repo.verify(); await repo.refresh();
assert.equal(remote.calls.filter(c => c.path.includes('/git/blobs/') && c.method === 'GET').length, 1, 'only the cloud publishing manifest is downloaded');
const target = { ...initialState, files: ['index.html', 'publish-state.json', '.nojekyll'] };
const files = new Map([['index.html', 'new reader'], ['publish-state.json', JSON.stringify(target)], ['.nojekyll', '']]);
const originalHead = remote.head;
const job = await repo.writeFiles(files, await repo.state()); assert.equal(job.base, originalHead);
const progressMessages = [];
await repo.push(job, undefined, message => progressMessages.push(message)); assert.equal(remote.files.get('index.html').toString(), 'new reader');
assert(progressMessages.some(message => message.startsWith('正在上传变化文件：')));
assert(progressMessages.includes('文件上传完成，正在建立新的发布版本…'));
assert(progressMessages.includes('正在提交发布版本到分享仓库…'));
assert(remote.files.has('README.md') && remote.files.has('private-note.md'));
repo = create(); await repo.refresh();
const unchanged = await repo.writeFiles(files, await repo.state());
assert.equal(Object.keys(unchanged.expected).length, 0);
const count = remote.calls.filter(c => c.method !== 'GET').length;
await repo.push(unchanged);
assert.equal(remote.calls.filter(c => c.method !== 'GET').length, count, 'identical files create no blob/tree/commit/update requests');
const changed = new Map(files); changed.set('index.html', 'changed again');
const delta = await repo.writeFiles(changed, await repo.state()); assert.deepEqual(Object.keys(delta.expected), ['index.html']);
await repo.push(delta);
repo = create(); await repo.refresh();
const removed = new Map([['index.html', 'changed again'], ['publish-state.json', JSON.stringify(initialState)]]);
const removal = await repo.writeFiles(removed, await repo.state()); assert.equal(removal.expected['.nojekyll'], null);
await repo.push(removal); assert(!remote.files.has('.nojekyll')); assert(remote.files.has('README.md'));
repo = create(); await repo.refresh();
const race = await repo.writeFiles(files, await repo.state()); remote.advance();
await assert.rejects(() => repo.push(race), /生成期间发生变化/);
repo = create(); await repo.refresh();
const uncertain = await repo.writeFiles(files, await repo.state()); remote.loseResponse = true;
await assert.rejects(() => repo.push(uncertain), /lost response/);
// A new publisher after restart regenerates the same target and discovers the completed push.
repo = create(); await repo.refresh();
const recovered = await repo.writeFiles(files, await repo.state()); assert.equal(Object.keys(recovered.expected).length, 0);
await repo.push(recovered);
remote.truncated = true; await assert.rejects(() => create().refresh(), /截断/); remote.truncated = false;
remote.mode = '120000'; await assert.rejects(() => create().refresh(), /符号链接/); remote.mode = '100644';
await repo.refresh();
const invalid = new Map(files); invalid.set('.obsidian/data.json', 'private');
await assert.rejects(() => repo.writeFiles(invalid, target), /非法/);
const unrelated = new Map(files); unrelated.set('reader/unmanaged.css','new');
const unmanagedRemote = shareRemoteFixture({ 'reader/unmanaged.css':'existing' });
const isolated = create(); isolated.api = async args => JSON.stringify(await unmanagedRemote.request(args[0], 'GET'));
await assert.rejects(() => isolated.refresh(), /没有发布清单/);
// Inspecting an empty repository is read-only; publication initializes only its ownership metadata.
let empty = true, initialized;
const emptyCalls = [];
const emptyRepo = create();
emptyRepo.api = async (args, input) => {
  const method = args[args.indexOf('--method') + 1], body = input ? JSON.parse(input) : undefined;
  emptyCalls.push({ path: args[0], method });
  if (empty && args[0].includes('/git/ref/')) throw Error('HTTP 409 empty');
  if (empty && args[0].includes('/branches?')) return '[]';
  if (empty && args[0].endsWith('/contents/publish-state.json')) {
    assert.equal(method, 'PUT'); assert.equal(body.branch, 'main');
    initialized = shareRemoteFixture({ 'publish-state.json': Buffer.from(body.content, 'base64') });
    empty = false; return '{}';
  }
  return JSON.stringify(await initialized.request(args[0], method, body));
};
await emptyRepo.refresh();
assert(emptyCalls.every(call => call.method === 'GET'));
const first = await emptyRepo.writeFiles(files, await emptyRepo.state());
await emptyRepo.push(first);
assert.equal(initialized.files.get('index.html').toString(), 'new reader');
assert(!initialized.files.has('.git'));
const noAccess = create(); noAccess.api = async () => { throw Error('HTTP 403 denied'); };
await assert.rejects(() => noAccess.refresh(), /403 denied/);
const pagesCheck = create();
pagesCheck.api = async () => { throw Error('gh: Not Found (HTTP 404)'); };
assert.equal(await pagesCheck.deployment('test-commit'), '尚未启用');
pagesCheck.api = async ([path]) => {
  if (path.endsWith('/builds/latest')) throw Error('HTTP 404');
  return '{}';
};
assert.equal(await pagesCheck.deployment('test-commit'), '网站部署中 · 尚无构建状态');
let cliCalls = 0, fallbacks = 0;
const failedCli = { sync: { exec: async () => { cliCalls++; throw Error('TLS handshake failed'); } } };
const fallback = new FallbackShareRepository(failedCli, { owner: 'test', repo: 'public', branch: 'main' }, 'fixture-token', () => { fallbacks++; });
await fallback.verify(); await fallback.refresh();
assert.equal(cliCalls, 1, 'a failed CLI connection is not retried within the publish job');
assert.equal(fallbacks, 1, 'the job switches to the local API token');
await assert.rejects(() => new FallbackShareRepository(failedCli, { owner: 'test', repo: 'public', branch: 'main' }, '', () => {}).verify(), /TLS handshake failed/);
let unsafeFallbacks = 0;
const uncertainCli = new FallbackShareRepository({ sync: { exec: async () => { throw Error('connection reset'); } } }, { owner: 'test', repo: 'public', branch: 'main' }, 'fixture-token', () => { unsafeFallbacks++; });
await assert.rejects(() => uncertainCli.api(['repos/test/public/git/blobs', '--method', 'POST', '--input', '-'], JSON.stringify({ content: 'x' })), /connection reset/);
assert.equal(unsafeFallbacks, 0, 'an uncertain write is not replayed through the fallback transport');
const eofMessage = 'Get "https://api.github.com/repos/test/public": EOF';
assert.equal(canFallbackToApi(Error(eofMessage)), true, 'GET EOF can switch transport');
assert.equal(canFallbackToApi(Error('unexpected EOF'), 'POST'), false, 'EOF does not replay an uncertain write');
assert.equal(canFallbackToApi(Error('EOF'), 'PATCH'), false, 'EOF does not replay a branch update');
let eofCliCalls = 0, eofFallbacks = 0;
const eofCli = new FallbackShareRepository({ sync: { exec: async () => { eofCliCalls++; throw Error(eofMessage); } } }, { owner: 'test', repo: 'public', branch: 'main' }, 'fixture-token', () => { eofFallbacks++; });
await eofCli.verify(); await eofCli.refresh();
assert.equal(eofCliCalls, 1, 'GET EOF switches subsequent requests away from CLI');
assert.equal(eofFallbacks, 1);
const eofWrite = new FallbackShareRepository({ sync: { exec: async () => { throw Error(eofMessage); } } }, { owner: 'test', repo: 'public', branch: 'main' }, 'fixture-token');
await assert.rejects(() => eofWrite.api(['repos/test/public/git/blobs', '--method', 'POST'], JSON.stringify({ content: 'x' })), /EOF/);
// Upload independent blobs together, but publish no tree if any upload fails.
const parallelRemote = shareRemoteFixture({ 'index.html': 'old', 'publish-state.json': JSON.stringify(initialState) });
const parallelRepo = create();
let uploadsActive = 0, uploadsPeak = 0, rejectUpload = false;
const uploads = [];
parallelRepo.api = async (args, input) => {
  const method = args[args.indexOf('--method') + 1], body = input ? JSON.parse(input) : undefined;
  if (args[0].endsWith('/git/blobs') && method === 'POST') {
    const upload = (async () => {
      uploadsPeak = Math.max(uploadsPeak, ++uploadsActive);
      try {
        await new Promise(resolve => setTimeout(resolve, 5));
        if (rejectUpload) throw Error('fixture upload failed');
        return JSON.stringify(await parallelRemote.request(args[0], method, body));
      } finally { uploadsActive--; }
    })();
    uploads.push(upload); return upload;
  }
  return JSON.stringify(await parallelRemote.request(args[0], method, body));
};
await parallelRepo.refresh();
const parallelFiles = new Map([['index.html', 'new']]);
for (let i = 0; i < 10; i++) parallelFiles.set(`reader/test-${i}.css`, `style-${i}`);
parallelFiles.set('publish-state.json', JSON.stringify({ version: 1, notes: {}, files: [...parallelFiles.keys(), 'publish-state.json'] }));
await parallelRepo.push(await parallelRepo.writeFiles(parallelFiles, await parallelRepo.state()));
assert.equal(uploadsPeak, 4, 'upload concurrency is bounded at four');
for (const [path, content] of parallelFiles) assert.equal(parallelRemote.files.get(path).toString(), content);
await parallelRepo.refresh();
for (let i = 0; i < 10; i++) parallelFiles.set(`reader/test-${i}.css`, `changed-${i}`);
const failedJob = await parallelRepo.writeFiles(parallelFiles, await parallelRepo.state());
const safeHead = parallelRemote.head;
rejectUpload = true;
await assert.rejects(() => parallelRepo.push(failedJob), /fixture upload failed/);
await Promise.allSettled(uploads);
assert.equal(parallelRemote.head, safeHead, 'failed concurrent uploads leave the published branch untouched');

// Exercise the large-file path with real Git commands against a local remote.
const { stdout: gitVersion } = await promisify(execFile)('git', ['--version']).catch(() => ({ stdout: '' }));
if (gitVersion) {
  const gitBundle = await esbuild.build({ entryPoints: ['src/features/share/gitPublish.ts'], bundle: true, write: false, platform: 'node', format: 'cjs' });
  const gitContext = vm.createContext({ module: { exports: {} }, require: createRequire(import.meta.url), process });
  gitContext.window = gitContext;
  vm.runInContext(gitBundle.outputFiles[0].text, gitContext);
  const gitFixture = await mkdtemp(join(tmpdir(), 'share-git-test-'));
  try {
    const remotePath = join(gitFixture, 'remote');
    const localRemote = pathToFileURL(remotePath).href;
    const exec = promisify(execFile);
    const runGit = async (args, input) => (await new Promise((resolve, reject) => {
      const process = execFile('git', ['-c', `url.${localRemote}.insteadOf=https://github.com/test/public.git`, ...args],
        (error, stdout, stderr) => error ? reject(Error(stderr || error.message)) : resolve(stdout));
      process.stdin?.end(input);
    })).trim();
    await exec('git', ['init', '-b', 'main', remotePath]);
    await runGit(['-C', remotePath, 'config', 'receive.denyCurrentBranch', 'updateInstead']);
    await runGit(['-C', remotePath, 'config', 'uploadpack.allowFilter', 'true']);
    await writeFile(join(remotePath, 'README.md'), 'keep me');
    await writeFile(join(remotePath, 'index.html'), 'old reader');
    await writeFile(join(remotePath, '.nojekyll'), '');
    await runGit(['-C', remotePath, 'add', '--', '.']);
    await runGit(['-C', remotePath, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-m', 'Setup']);
    const readRef = () => runGit(['-C', remotePath, 'rev-parse', 'HEAD']);
    const largeReader = Buffer.alloc(5_452_899, 'A');
    const sha = createHash('sha1').update(`blob ${largeReader.length}\0`).update(largeReader).digest('hex');
    const gitJob = { base: await readRef(), expected: { 'index.html': sha, '.nojekyll': null } };
    const gitHost = { sync: { exec: (program, args, _auth, _trim, _timeout, _progress, input) => program === 'git'
      ? runGit(args, input) : JSON.stringify({ login: 'test', id: 42 }) } };
    const gitProgress = [];
    const pushed = await gitContext.module.exports.pushShareWithGit(gitHost, { owner: 'test', repo: 'public', branch: 'main' },
      gitJob, new Map([['index.html', largeReader]]), async pending => {
        assert.match(pending.commit, /^[a-f0-9]{40}$/);
        assert.equal(await readRef(), gitJob.base, 'save the job before advancing the remote');
      }, message => gitProgress.push(message), readRef);
    assert.match(pushed, /^[a-f0-9]{40}$/);
    assert.equal(await readRef(), pushed);
    assert.equal(await runGit(['-C', remotePath, 'rev-parse', 'HEAD:index.html']), sha);
    assert.equal(await runGit(['-C', remotePath, 'show', 'HEAD:README.md']), 'keep me');
    assert.equal(await runGit(['-C', remotePath, 'ls-tree', 'HEAD', '--', '.nojekyll']), '');
    assert(gitProgress.some(message => message.includes('通过 Git 压缩上传')));
  } finally {
    await rm(gitFixture, { recursive: true, force: true });
  }
}
console.log('Direct API publishing passed: no CLI/clone/sync baseline or disk cache, metadata-only reads, blob-hash deltas, unchanged no-op, scoped deletion, races and restart recovery.');
