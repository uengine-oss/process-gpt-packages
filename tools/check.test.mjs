import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { checkAll } from './check.mjs'
const ROOT = new URL('../packages', import.meta.url).pathname
const broken = (change) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pkg-')); fs.cpSync(ROOT, d, { recursive: true }); change(d); const r = checkAll(d); fs.rmSync(d, { recursive: true, force: true }); return r.problems }
const edit = (f, fn) => (d) => { const p = path.join(d, f), v = JSON.parse(fs.readFileSync(p, 'utf8')); fn(v); fs.writeFileSync(p, JSON.stringify(v)) }

test('the packages here are in the format', () => assert.deepEqual(checkAll(ROOT).problems, []))
test('a broken package is told where it is broken', () => {
  const at = (ps, s) => assert.ok(ps.some((p) => p.at.includes(s)), JSON.stringify(ps))
  at(broken(edit('customer-register/manifest.json', (m) => { m.version = '1.0' })), 'version')
  at(broken(edit('customer-register/data/tables.json', (t) => { t.ops.push({ op: 'drop_table', table: 't-customer' }) })), 'tables.json.ops[1]')
  at(broken(edit('customer-register/data/tables.json', (t) => { t.sql = 'select 1' })), 'tables.json.sql')
  at(broken((d) => fs.writeFileSync(path.join(d, 'customer-register/skills/customer-duplicate-check/run.py'), 'print(1)')), 'run.py')
  at(broken((d) => fs.symlinkSync('/etc/hosts', path.join(d, 'customer-register/README2.md'))), 'README2.md')
  at(broken((d) => fs.rmSync(path.join(d, 'customer-register'), { recursive: true })), 'manifest.json')
  at(broken(edit('sales-pipeline/data/tables.json', (t) => { t.ops[0].label = '거래처' })), 't-customer')
})
