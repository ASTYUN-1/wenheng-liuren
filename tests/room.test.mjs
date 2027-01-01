import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const room = new URL('../room/', import.meta.url)
const read = path => JSON.parse(readFileSync(new URL(path, room), 'utf8'))
const chart = { day: '辛巳', upper: '丑辰申亥', tr: '申亥寅', life: [{ birth: '子', year: '未' }] }
function invoke(mode, input) {
  const proc = spawnSync(process.execPath, ['解课.mjs', mode], {
    cwd: fileURLToPath(room), input: JSON.stringify(input), encoding: 'utf8', timeout: 30000
  })
  if (proc.error) throw proc.error
  return proc
}
function run(mode, input = {}) {
  const proc = invoke(mode, input)
  assert.equal(proc.status, 0, proc.stderr)
  return JSON.parse(proc.stdout)
}

test('原版清单与公开依赖一致', () => {
  const { files } = read('SOURCE.json')
  const originals = Object.values(files).filter(x => x.group === 'room')
  assert.equal(originals.length, 47)
  assert.equal(originals.filter(x => x.original_sha256 === x.public_sha256).length, 46)
  const sums = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, v.public_sha256]))
  assert.deepEqual(sums, read('核对清单.json'))
  const receipt = run('自检')
  assert.equal(receipt.模式, '本机日常')
  assert.equal(receipt.已核文件, Object.keys(files).length)
})

test('无盘可查二十四章及全部编号，课经可按名称查阅', async () => {
  const { lookup } = await import('../room/内核/六壬理法研究/13-学用联想/用端/查用.mjs')
  const chapters = run('查用', { lookup: { list: '会纂' } }).查用.条目
  assert.equal(chapters.length, 24)
  const ids = new Set()
  for (const { 标识 } of chapters) {
    for (const { 编号 } of lookup({ lookup: { open: 标识 } }).条目) {
      const item = lookup({ lookup: { open: 编号 } })
      assert.equal('会纂/' + item.章, 标识, 编号)
      assert.equal(item.编号, 编号)
      assert.ok(item.取法 && item.定位.length, 编号)
      if (编号 === 'T37') assert.deepEqual(item.定位, ['另附旁证'])
      else assert.ok(item.原文含夹注, 编号)
      assert.ok(!ids.has(编号), 编号)
      ids.add(编号)
    }
  }
  assert.equal(ids.size, 327)
  assert.equal(run('课经', { study: '游子' }).课经.研读[0].课名, '游子')
})

test('看盘与年命共用同盘依据，简盘不补齐十二宫', () => {
  const view = run('看盘', { chart })
  assert.equal(view.基础信息.日柱, '辛巳')
  assert.equal(view.已见天支.辰.临, '丑')
  assert.equal(view.十二宫, undefined)
  assert.deepEqual(view.三传.初.空亡, ['旬空'])
  const life = run('年命', { chart })
  assert.equal(life.同盘核对, view.同盘核对)
  assert.equal(life.年命.逐人[0].本命.支, '子')
  assert.equal(life.年命.逐人[0].命上神.支, '卯')
})

test('旁通和异读把已核与未核的关系分开', () => {
  const readings = ['试核〔B生A〕。', '另核〔D生A〕。']
  const check = run('旁通', { chart, reading: readings.join('') }).复查
  assert.deepEqual(check.盘据成立, ['B生A'])
  assert.deepEqual(check.未核到, ['D生A'])
  const rows = run('异读', { chart, readings }).分读
  assert.deepEqual(rows[0].已核, check.盘据成立)
  assert.deepEqual(rows[1].未核, check.未核到)
})

test('理法、关系、取类和辨用保留简盘限制', () => {
  const terms = ['壬归']
  assert.equal(run('理法', { chart, principle: { terms } }).理法.壬归.本传, chart.tr)
  assert.ok(run('关系', { chart }).作用.先查.length)
  assert.equal(run('取类', { chart, question: '能找到钥匙吗？' }).取类.状态, '暂缓')
  assert.equal(run('辨用', { chart, review: { ask: '回款' } }).辨用.心镜.分占.题, '回款')
})

test('会纂辨别共用盘据，分占按指定占类查章', () => {
  const weather = run('会纂', { chart, chapter: '天时', topic: '晴雨' }).会纂
  assert.ok(weather.合看.some(x => x.includes('一处两读')))
  const { 分占 } = run('分占', { chart, category: '婚恋', topic: '成婚' })
  assert.equal(分占.会纂.章, '婚姻')
  assert.deepEqual(分占.会纂.分题, ['成婚'])
})

test('看盘拒绝夹带题面或反馈', () => {
  for (const extra of [{ question: '晴雨如何？' }, { feedback: true }]) {
    const proc = invoke('看盘', { chart, ...extra })
    assert.equal(proc.status, 1)
    assert.match(proc.stderr, /只收盘据|只接本题允许字段/)
    assert.equal(proc.stdout, '')
  }
})
