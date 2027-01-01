import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

process.env.DATABASE_PATH = ':memory:';
const { db } = await import('../src/db/index.js');
const { ledgerService } = await import('../src/services/ledgerService.js');
const { default: voice } = await import('../src/routes/voice.js');
const { default: transactions } = await import('../src/routes/transactions.js');
const app = express();
app.use(express.json());
app.use('/api/transactions', transactions);
app.use('/api/voice', voice);
const server = app.listen(0, '127.0.0.1');
await new Promise<void>(resolve => server.once('listening', resolve));
const address = server.address() as {port: number};
const url = 'http://127.0.0.1:' + address.port + '/api/transactions/';
after(() => { server.close(); db.close(); });

async function post(path: string, payload?: object) {
  const res = await fetch(url + path, { method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload ?? {}) });
  return { status: res.status, body: await res.json() };
}
function customer(id: string) {
  db.prepare('INSERT INTO customers VALUES (?, ?, NULL, ?, 0, ?, ?, ?)')
    .run(id, 'Synthetic Customer', 'not-a-phone', 'Added', '2026-01-01', '2026-01-01');
}

test('empty count, concurrent retry, conflict and fractional rupees', async () => {
  assert.deepEqual(ledgerService.getSummary(), {totalOutstanding: 0, customersOwingCount: 0, todayEntriesCount: 0});
  customer('demo');
  const payload = {customerId: 'demo', amount: 0.1, confirmationId: 'review-credit-1', source: 'manual'};
  const [one,two] = await Promise.all([post('credit', payload), post('credit', payload)]);
  assert.equal(one.status, 201); assert.equal(two.status, 201);
  assert.equal(one.body.data.transaction.id, two.body.data.transaction.id);
  assert.equal(two.body.data.customer.outstanding, 0.1);
  assert.equal((await post('credit', {...payload, amount: 1})).status, 409);
  assert.equal((await post('payment', payload)).status, 409);
  const next = await post('credit', {...payload, amount: 0.2, confirmationId: 'review-credit-2'});
  assert.equal(next.body.data.customer.outstanding, 0.3);
  const pay = {...payload, amount: 0.4, confirmationId: 'review-payment'};
  const firstPay = await post('payment', pay);
  assert.equal(firstPay.body.data.customer.outstanding, -0.1);
  assert.equal((await post('payment', pay)).body.data.transaction.id, firstPay.body.data.transaction.id);
  const undo = firstPay.body.data.transaction.id + '/undo';
  const undone = await post(undo);
  const undoneAgain = await post(undo);
  assert.equal(undoneAgain.body.data.customer.outstanding, 0.3);
  assert.equal(undone.body.data.transaction.undoneAt, undoneAgain.body.data.transaction.undoneAt);
  assert.equal((await post('payment', pay)).body.data.transaction.status, 'undone');
  assert.equal(ledgerService.getSummary().todayEntriesCount, 2);
  for (const amount of [0, -1, 0.001, 'NaN', null, true, '1e2', 1e20]) {
    assert.equal((await post('credit', {...payload, amount, confirmationId: 'invalid-id'})).status, 400);
  }
  assert.equal((await post('credit', {...payload, confirmationId: undefined})).status, 400);
  assert.equal((await post('credit', {...payload, customerId: 'missing', confirmationId: 'unknown-customer'})).status, 404);
});

test('IST boundary counts timestamps with explicit offsets and excludes undone rows', () => {
  customer('boundary');
  const insert = db.prepare(`INSERT INTO transactions
    (id,customer_id,customer_name,type,amount,timestamp,display_time,status,source)
    VALUES (?, 'boundary', 'Synthetic', 'credit', 1, ?, '', ?, 'manual')`);
  insert.run('early', '2026-01-02T18:29:59Z', 'confirmed');
  insert.run('midnight', '2026-01-02T18:30:00Z', 'confirmed');
  insert.run('local', '2026-01-03T01:00:00+05:30', 'confirmed');
  insert.run('undone', '2026-01-03T02:00:00+05:30', 'undone');
  assert.equal(ledgerService.getSummary(new Date('2026-01-02T18:29:59Z')).todayEntriesCount, 1);
  assert.equal(ledgerService.getSummary(new Date('2026-01-02T18:30:00Z')).todayEntriesCount, 2);
});

test('voice confirmation retries retain draft identity', async () => {
  customer('voice-demo');
  const draft = {draftId:'synthetic-voice-draft',customerId:'voice-demo',
    amount:21.35, intent:'payment', transcript:'Synthetic voice review',
    customerName:'Synthetic Customer', currentOutstanding:0, confirmationPrompt:'Confirm?'};
  const confirm = async (value: object) => {
    const response = await fetch(url.replace('transactions/', 'voice/confirm'), {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({draft:value})});
    return { status: response.status, body: await response.json() };
  };
  const first = await confirm(draft);
  const second = await confirm(draft);
  assert.equal(first.status, 200);
  assert.equal(second.body.data.transactionId, first.body.data.transactionId);
  assert.equal(second.body.data.updatedBalance, -21.35);
  assert.equal((await confirm({...draft, amount:10})).status, 409);
});
