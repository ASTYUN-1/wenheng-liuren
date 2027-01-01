// Offline checks using synthetic input. No model, API token or chart engine.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { packet, result } from '../v55/tools/tests/fixtures/liuren-adjudication-v2.mjs';
import { validateInput, validateOutput } from '../v55/tools/liuren-adjudication-contract.mjs';
import { createRuntime } from '../v63/tools/cognitive-runtime/index.mjs';

const clean = packet();
assert.equal(validateOutput(result(), validateInput(clean)).status, 'completed');
assert.throws(() => validateInput({ ...clean, known_result: '先告诉模型结果' }), /unexpected/);
console.log('55 版｜合成材料通过，夹带已知结果的输入被拒绝。');

const storeDir = await mkdtemp(join(tmpdir(), 'wenheng-demo-'));
try {
  const runtime = createRuntime({ storeDir });
  const id = 'demo';
  await runtime.init({
    id, mode: 'development',
    packet: { question: '演示前提变化对后续判断的影响', chart: { example: true } },
    binding: { release: 'demo', chartSha256: 'synthetic', sourceVersion: 'example-v1' },
  });
  let step = 0;
  async function record(entry, revisiting = false) {
    const request = await runtime.requestDecision(id);
    const { requestId, expectedVersion } = request;
    const action = {
      id: 'step_' + ++step, type: revisiting ? 'REVISIT' : 'CONTINUE',
      operation: revisiting ? 'revise' : 'record', target: revisiting ? entry.id : id,
      purpose: '检查一处前提', gap: '原始信息需要核对', expectedChange: '更新证据状态',
      inputs: {}, changes: { upsert: [entry] },
    };
    const decision = {
      schema: 'liuren-cognitive-decision-v1', requestId, expectedVersion,
      diagnosis: { gap: action.gap, publicBasis: '示例只使用虚构材料' }, action,
    };
    const accepted = await runtime.acceptDecision(id, { requestId, expectedVersion, decision });
    return runtime.execute(id, { expectedVersion: accepted.version, action });
  }
  const premise = { id: 'basis', kind: 'evidence', content: { description: '约定周五交付' }, dependsOn: [] };
  await record(premise);
  await record({ id: 'derived', kind: 'evidence', content: { description: '周六验收可行，须先交付' },
    dependsOn: [{ id: 'basis', version: 1 }] });
  await record({ ...premise, content: { description: '交付时间更正为下周一' } }, true);
  const state = await runtime.read(id);
  assert.equal(state.entries.basis.version, 2);
  assert.equal(state.entries.derived.status, 'invalidated');
  console.log('63 版｜交付时间从周五改到下周一，依赖原日期的“周六验收”判断已失效。');
} finally {
  await rm(storeDir, { recursive: true, force: true });
}

