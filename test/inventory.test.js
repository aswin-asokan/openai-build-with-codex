'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'TEST-007', name: 'Test product', stock, reserved, price: 10 };
}

function routeOrderItem(qty) {
  return {
    id: 7,
    sku: 'TEST-007',
    name: 'Test product',
    hsn: '1006',
    price: 10,
    qty
  };
}

test('inventory.check allows buying exactly the last sellable unit', () => {
  const products = [product(1, 0)];
  assert.deepEqual(inventory.check(products, [{ id: 7, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantities above sellable stock', () => {
  const products = [product(1, 0)];
  assert.deepEqual(inventory.check(products, [{ id: 7, qty: 2 }]), {
    ok: false,
    msg: 'Test product is out of stock (1 sellable available)'
  });
});

test('inventory.check rejects a zero quantity', () => {
  const products = [product(1, 0)];
  assert.deepEqual(inventory.check(products, [{ id: 7, qty: 0 }]), {
    ok: false,
    msg: 'Quantity must be greater than zero'
  });
});

test('inventory.check allows the last unit after subtracting reserved stock', () => {
  const products = [product(4, 3)];
  assert.equal(inventory.getSellableStock(products[0]), 1);
  assert.deepEqual(inventory.check(products, [{ id: 7, qty: 1 }]), { ok: true });
});

test('cancelling a pending route-shaped order restores stock', () => {
  const db = {
    products: [product(5, 2)],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items: [routeOrderItem(1)]
    }]
  };
  const before = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  const result = orders.cancel(db, 1001, 'test cancellation');
  const afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 4, reserved: 2 });
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
});

test('FIX: inventory.check accepts exactly the remaining sellable quantity and rejects zero or excess', () => {
  const products = [product(4, 3)];
  assert.deepEqual(inventory.check(products, [{ id: 7, qty: 1 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 7, qty: 2 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 7, qty: 0 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 7, qty: 1 }, { id: 7, qty: 1 }]).ok, false);
});

test('FIX: cancelling restores deducted stock once for route-shaped items', () => {
  const db = {
    products: [product(5, 2)],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items: [routeOrderItem(1)]
    }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, {
    stock: 4,
    reserved: 2
  });

  const cancelled = orders.cancel(db, 1001, 'test cancellation');
  assert.equal(cancelled.ok, true);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, {
    stock: 5,
    reserved: 2
  });

  const cancelledAgain = orders.cancel(db, 1001, 'second attempt');
  assert.equal(cancelledAgain.ok, false);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, {
    stock: 5,
    reserved: 2
  });
});
