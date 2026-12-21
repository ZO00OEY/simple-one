import type SimplePlugin from "../../main";
import { desktopProcess, type NodeFiles, type NodePath } from "../../shared/desktopNode";
import { managedPath, type ShareManifest } from "./model";
import type { PublishJob } from "./repository";

interface TemporaryFiles extends NodeFiles {
  mkdtemp(prefix: string): Promise<string>;
  rm(path: string, options: { recursive: true; force: true }): Promise<void>;
  writeFile(path: string, value: Uint8Array): Promise<void>;
  writeFile(path: string, value: string, encoding: "utf8"): Promise<void>;
}

export async function pushShareWithGit(host: SimplePlugin, site: ShareManifest["site"], job: PublishJob,
  generated: ReadonlyMap<string, Uint8Array>, persist: (job: PublishJob) => Promise<void>,
  progress: (message: string) => void, readRef: () => Promise<string>): Promise<string | undefined> {
  const nodeRequire = desktopProcess?.versions?.node
    ? (window as unknown as { require?: (name: string) => unknown }).require : undefined;
  if (!nodeRequire) return;
  const fs = (nodeRequire("fs") as { promises: TemporaryFiles }).promises;
  const path = nodeRequire("path") as NodePath;
  const { tmpdir } = nodeRequire("os") as { tmpdir: () => string };
  const changes = Object.entries(job.expected);
  if (changes.some(([name]) => !managedPath(name))) throw new Error("发布计划越出公开文件范围。");

  let root: string | undefined;
  let temp: string | undefined;
  try {
    await host.sync.exec("git", ["--version"], false, true, 10_000);
    const account = JSON.parse(await host.sync.exec("gh", ["api", "user"], false, true, 30_000)) as { login: string; id: number };
    if (typeof account.login !== "string" || !/^[A-Za-z0-9-]+$/.test(account.login) || !Number.isSafeInteger(account.id)) return;
    root = await fs.realpath(tmpdir());
    const folder = await fs.mkdtemp(path.join(root, "simple-one-share-"));
    temp = folder;
    const checkout = path.join(folder, "repo.git");
    const git = (cwd: string, args: string[], input?: string) => host.sync.exec("git", ["-C", cwd,
      "-c", "http.version=HTTP/1.1", "-c", "core.hooksPath=" + path.join(folder, "hooks"), ...args], true, true, 240_000, undefined, input);
    const remote = `https://github.com/${site.owner}/${site.repo}.git`;
    progress("正在准备大文件的 Git 压缩上传…");
    await git(folder, ["clone", "--bare", "--depth=1", "--filter=blob:none", "--single-branch", "--no-tags", "--branch", site.branch, "--", remote, checkout]);
    if (await git(checkout, ["rev-parse", "HEAD"]) !== job.base) throw new Error("准备上传时云端分支已变化。");
    await git(checkout, ["read-tree", job.base]);
    const inputFile = path.join(folder, "blob");
    const indexLines: string[] = [];
    for (const [name, expected] of changes) {
      if (expected === null) {
        indexLines.push(`0 ${"0".repeat(40)}\t${name}\0`);
        continue;
      }
      const bytes = generated.get(name);
      if (!bytes) throw new Error("目标文件变化，请重新生成。");
      await fs.writeFile(inputFile, bytes);
      const sha = await git(checkout, ["hash-object", "-w", "--no-filters", "--", inputFile]);
      if (sha !== expected) throw new Error("文件上传哈希校验失败。");
      indexLines.push(`100644 ${sha}\t${name}\0`);
    }
    await git(checkout, ["update-index", "-z", "--index-info"], indexLines.join(""));
    const tree = await git(checkout, ["write-tree"]);
    const result = await git(checkout, ["-c", `user.name=${account.login}`, "-c",
      `user.email=${account.id}+${account.login}@users.noreply.github.com`, "-c", "commit.gpgsign=false",
      "commit-tree", tree, "-p", job.base, "-m", "Update shared notes"]);
    if (!/^[a-f0-9]{40}$/.test(result)) throw new Error("Git 提交格式不正确。");
    if (await readRef() !== job.base) throw new Error("推送前云端出现新提交，请重新发布。");
    job.commit = result;
    await persist(job);
    progress(`正在通过 Git 压缩上传 ${changes.length} 项变更…`);
    try {
      await git(checkout, ["push", "--no-follow-tags", "--", remote, `${result}:refs/heads/${site.branch}`]);
    } catch (error) {
      if (await readRef().catch(() => "") === result) return result;
      throw error;
    }
    if (await readRef() !== result) throw new Error("Git 推送结果尚未确认，请重新检查远端状态。");
    return result;
  } catch (error) {
    if (job.commit || await readRef() !== job.base) throw error;
    progress("Git 压缩上传未能启动，正在改用 GitHub API…");
    return;
  } finally {
    if (root && temp) {
      const resolved = await fs.realpath(temp).catch(() => "");
      if (resolved && path.dirname(resolved) === root && path.relative(root, resolved).startsWith("simple-one-share-")) {
        await fs.rm(resolved, { recursive: true, force: true }).catch(() => {});
      }
    }
  }
}
