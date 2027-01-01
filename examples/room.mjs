// 沿用《操作》中的简盘。只演示工具如何处理同一处盘据的两种读法。
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const entry = fileURLToPath(new URL('../room/解课.mjs', import.meta.url))
const chart = { day: '辛巳', upper: '丑辰申亥', tr: '申亥寅' }
function run(mode, extra = {}) {
  const input = JSON.stringify({ chart, ...extra })
  return JSON.parse(execFileSync(process.execPath, [entry, mode], { input, encoding: 'utf8' }))
}

const view = run('看盘')
const study = run('会纂', { chapter: '天时', topic: '晴雨' })
if (view.同盘核对 !== study.同盘核对) throw Error('两次查阅使用的盘不同')

const point = view.已见天支.辰
console.log('辛巳日，四上丑辰申亥，三传申亥寅。')
console.log('看盘可见，辰临' + point.临 + '，位于' + point.兼位.join('、') + '。')
console.log('\n查《会纂》天时章的晴雨条目')
for (const line of study.会纂.合形) console.log('  ' + line)
console.log('\n合看')
for (const line of study.会纂.合看) console.log('  ' + line)
