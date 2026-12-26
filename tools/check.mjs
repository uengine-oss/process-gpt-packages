#!/usr/bin/env node
// 패키지가 형식에 맞는지 확인한다. 설치하는 서버(Process GPT Lite)가 쓰는 것과 같은 코드(tools/lib)로 본다. 외부 라이브러리는 쓰지 않는다.
//   node tools/check.mjs                     모든 패키지
//   node tools/check.mjs --against main      그 가지 · 커밋과 견주어, 버전을 올리지 않고 내용만 바꾼 것도 찾는다
//   node tools/check.mjs --dir <폴더>        다른 자리의 packages 폴더
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { readPackage, differs, newer, FormatError } from './lib/format.js'

export function filesOf(dir) {
  const out = new Map(), bad = []
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name), r = path.relative(dir, p).split(path.sep).join('/'); if (e.name === '.DS_Store') continue; if (e.isDirectory()) walk(p); else if (e.isFile()) out.set(r, fs.readFileSync(p)); else bad.push(r) } }
  walk(dir)
  if (bad.length) throw new FormatError(bad.map((at) => ({ at, ko: '링크나 특수 파일은 넣을 수 없어요', en: 'Links and special files are not allowed' })))
  return out
}
// → [{package, at, message}]
export function checkAll(root) {
  const problems = [], packages = new Map()
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    if (e.name === '.DS_Store') continue
    if (!e.isDirectory()) { problems.push({ package: e.name, at: '/', message: 'packages 아래에는 패키지 폴더만 둡니다' }); continue }
    try { packages.set(e.name, readPackage(filesOf(path.join(root, e.name)), { dir: e.name })) } catch (x) { if (!x.problems) throw x; for (const p of x.problems) problems.push({ package: e.name, at: p.at, message: p.ko }) }
  }
  const owner = new Map(), pids = new Map(), skills = new Map()
  for (const [id, p] of packages) {
    if (pids.has(p.spec.pid)) problems.push({ package: id, at: 'process-definition.json', message: `${pids.get(p.spec.pid)} 와 processDefinitionId 가 같습니다` }); pids.set(p.spec.pid, id)
    for (const t of p.pack.owns) { if (owner.has(t)) problems.push({ package: id, at: `tables.json ${t}`, message: `${owner.get(t).id} 도 이 테이블의 주인입니다 — 주인은 한 패키지뿐입니다` }); else owner.set(t, { id, op: p.pack.ops.find((o) => o.id === t) }) }
    for (const s of p.skills) { if (skills.has(s.name)) problems.push({ package: id, at: `skills/${s.name}`, message: `${skills.get(s.name)} 에 같은 이름의 스킬이 있습니다` }); skills.set(s.name, id) }
  }
  for (const [id, p] of packages) {
    for (const d of p.manifest.dependencies.packages) if (!packages.has(d)) problems.push({ package: id, at: 'manifest.json', message: `함께 필요한 패키지가 없습니다: ${d}` })
    for (const o of p.pack.ops.filter((x) => !p.pack.owns.includes(x.id))) {
      const own = owner.get(o.id)
      if (!own || !p.manifest.dependencies.packages.includes(own.id)) problems.push({ package: id, at: `tables.json ${o.id}`, message: '다른 패키지의 테이블을 가리키면 그 패키지를 dependencies.packages 에 적습니다' })
      else { const d = differs(o, own.op); if (d) problems.push({ package: id, at: `tables.json ${o.id}${d}`, message: `${own.id} 에 적힌 것과 다릅니다` }) }
    }
  }
  return { packages, problems }
}
function against(ref, root, packages) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'buffer', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }), problems = []
  const top = git('rev-parse', '--show-toplevel').toString().trim(), base = path.relative(fs.realpathSync(top), fs.realpathSync(root)).split(path.sep).join('/')
  for (const [id, p] of packages) {
    const names = git('ls-tree', '-r', '-z', '--name-only', '--full-tree', ref, '--', `${base}/${id}/`).toString().split('\0').filter(Boolean)
    if (!names.length) continue
    let was; try { was = readPackage(new Map(names.map((n) => [n.slice(`${base}/${id}/`.length), git('show', `${ref}:${n}`)]))) } catch { continue }
    if (was.digest !== p.digest && !newer(p.manifest.version, was.manifest.version)) problems.push({ package: id, at: 'manifest.json', message: `내용이 바뀌었는데 버전이 ${was.manifest.version} 그대로입니다 — 버전을 올려 주세요` })
  }
  return problems
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url).pathname)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
  const root = path.resolve(arg('--dir') || new URL('../packages', import.meta.url).pathname)
  const { packages, problems } = checkAll(root)
  if (arg('--against')) problems.push(...against(arg('--against'), root, packages))
  for (const [id, p] of packages) console.log(`  맞음  ${id} ${p.manifest.version} — 단계 ${p.spec.steps.length} · 스킬 ${p.skills.length} · 테이블 ${p.pack.owns.length}`)
  for (const p of problems) console.log(`  틀림  ${p.package}  ${p.at}\n        ${p.message}`)
  console.log(problems.length ? `\n고칠 것 ${problems.length}가지` : `\n패키지 ${packages.size}개 모두 형식에 맞습니다`)
  process.exitCode = problems.length ? 1 : 0
}
