'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function characterize(orderId, items, coupon, expectedInvoice, expectedCheckout) {
  const order = { id: orderId, items, coupon };
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const checkoutFigures = pricing.computeTotals(items, coupon);

  assert.deepEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total,
    lines: invoiceFigures.rows.map(({ gstPercent, line, lineTax }) => ({ gstPercent, line, lineTax }))
  }, expectedInvoice);
  assert.deepEqual({
    subtotal: checkoutFigures.subtotal,
    discount: checkoutFigures.discount,
    tax: checkoutFigures.tax,
    cgst: checkoutFigures.cgst,
    sgst: checkoutFigures.sgst,
    total: checkoutFigures.total
  }, expectedCheckout);
}

test('INVOICE MATCHES CHECKOUT: order #1001 uses 5% and 12% HSN slabs', () => {
  characterize(1001, [
    { name: 'Rice', price: 640, qty: 1, hsn: '1006', gstRate: null },
    { name: 'Ghee', price: 250, qty: 1, hsn: '0405', gstRate: null }
  ], '', {
    subtotal: 890, discount: 0, tax: 62, cgst: 31, sgst: 31, total: 952,
    lines: [{ gstPercent: 5, line: 640, lineTax: 32 }, { gstPercent: 12, line: 250, lineTax: 30 }]
  }, { subtotal: 890, discount: 0, tax: 62, cgst: 31, sgst: 31, total: 952 });
});

test('INVOICE MATCHES CHECKOUT: order #1002 applies SAVE10 before GST', () => {
  characterize(1002, [
    { name: 'Rice', price: 640, qty: 1, hsn: '1006', gstRate: null },
    { name: 'Pulses', price: 360, qty: 1, hsn: '0713', gstRate: null }
  ], 'SAVE10', {
    subtotal: 1000, discount: 100, tax: 45, cgst: 22.5, sgst: 22.5, total: 945,
    lines: [{ gstPercent: 5, line: 640, lineTax: 28.8 }, { gstPercent: 5, line: 360, lineTax: 16.2 }]
  }, { subtotal: 1000, discount: 100, tax: 45, cgst: 22.5, sgst: 22.5, total: 945 });
});

test('INVOICE MATCHES CHECKOUT: order #1004 applies the SAVE10 cap before GST', () => {
  characterize(1004, [
    { name: 'Rice', price: 2240, qty: 1, hsn: '1006', gstRate: null }
  ], 'SAVE10', {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    lines: [{ gstPercent: 5, line: 2240, lineTax: 104.5 }]
  }, { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 });
});

test('INVOICE MATCHES CHECKOUT: order #1008 retains 18% GST without a coupon', () => {
  characterize(1008, [
    { name: 'Tea', price: 500, qty: 1, hsn: '0902', gstRate: null }
  ], '', {
    subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
    lines: [{ gstPercent: 18, line: 500, lineTax: 90 }]
  }, { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 });
});

test('INVOICE FIX: invoice figures and GST slabs match checkout for all ticket orders', () => {
  const cases = [
    { id: 1001, coupon: '', items: [
      { name: 'Rice', price: 640, qty: 1, hsn: '1006', gstRate: null },
      { name: 'Ghee', price: 250, qty: 1, hsn: '0405', gstRate: null }
    ] },
    { id: 1002, coupon: 'SAVE10', items: [
      { name: 'Rice', price: 640, qty: 1, hsn: '1006', gstRate: null },
      { name: 'Pulses', price: 360, qty: 1, hsn: '0713', gstRate: null }
    ] },
    { id: 1004, coupon: 'SAVE10', items: [
      { name: 'Rice', price: 2240, qty: 1, hsn: '1006', gstRate: null }
    ] },
    { id: 1008, coupon: '', items: [
      { name: 'Tea', price: 500, qty: 1, hsn: '0902', gstRate: null }
    ] }
  ];

  for (const order of cases) {
    const invoiceFigures = invoice.computeInvoiceFigures(order);
    const checkoutFigures = pricing.computeTotals(order.items, order.coupon);
    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      gstPercents: invoiceFigures.rows.map((row) => row.gstPercent)
    }, {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total,
      gstPercents: checkoutFigures.lines.map((line) => line.gstPercent)
    }, `order #${order.id}`);
  }
});
