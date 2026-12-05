'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const mixedDateDb = {
  orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ]
};

function settlementDb() {
  return {
    nextSettlementId: 501,
    settlements: [],
    customers: [{
      id: 4,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }]
  };
}

test('orders.list sorts DD/MM/YYYY dates chronologically newest-first', () => {
  assert.deepEqual(orders.list(mixedDateDb).map((order) => order.id), [1, 2, 3]);
});

test('orders.list from filter includes local dates on or after the ISO boundary', () => {
  assert.deepEqual(orders.list(mixedDateDb, { from: '2022-01-30' }).map((order) => order.id), [1, 2]);
});

test('orders.list to filter includes local dates on or before the ISO boundary', () => {
  assert.deepEqual(orders.list(mixedDateDb, { to: '2022-03-15' }).map((order) => order.id), [1, 2, 3]);
});

test('dates.normalizeDateKey returns sortable keys for ISO and local dates', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement amount updates Meera balance to 732.01', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 4, 500, 'cash', 'counter payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('string settlement amount is normalized before updating the ledger', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 4, '500', 'cash', 'JSON string amount');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement amount is rejected without changing the ledger', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 4, 0);

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: negative settlement amount is rejected without changing the ledger', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 4, -25);

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('non-numeric settlement amount is rejected without changing the ledger', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 4, 'not-money');

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('FIX: orders sort newest first and ISO date picker boundaries include the correct dates', () => {
  assert.deepEqual(orders.list(mixedDateDb).map((order) => order.id), [1, 2, 3]);
  assert.deepEqual(orders.list(mixedDateDb, { from: '2022-01-30' }).map((order) => order.id), [1, 2]);
  assert.deepEqual(orders.list(mixedDateDb, { to: '2022-01-30' }).map((order) => order.id), [2, 3]);
  assert.deepEqual(orders.list(mixedDateDb, {
    from: '2022-01-30',
    to: '2022-03-15'
  }).map((order) => order.id), [1, 2]);
});

test('FIX: dates.normalizeDateKey returns a sortable ISO key for either accepted format', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.getFiscalYear('15/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');
});

test('FIX: settlement amount strings become numbers and invalid amounts are rejected', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 4, '500', 'cash', 'JSON string amount');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);

  for (const amount of [0, -25, 'not-money']) {
    const invalidDb = settlementDb();
    const invalidResult = ledger.recordSettlement(invalidDb, 4, amount);
    assert.equal(invalidResult.ok, false, `amount ${String(amount)} should be rejected`);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
    assert.equal(invalidDb.customers[0].balance, 1232.01);
    assert.equal(invalidDb.settlements.length, 0);
  }
});
