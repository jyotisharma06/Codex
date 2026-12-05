const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function order(id, items, coupon) {
  return { id, items, coupon };
}

test('CURRENT BEHAVIOUR: #1001 mixed 5% and 12% no coupon uses item gstRate', function () {
  const items = [
    { id: 'rice', name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: 5 },
    { id: 'ghee', name: 'Ghee', price: 200, qty: 1, hsn: '0405', gstRate: 12 }
  ];
  const o = order('1001', items, '');
  const figures = invoice.computeInvoiceFigures(o);
  const totals = pricing.computeTotals(items, '');
  assert.deepEqual(totals, {
    subtotal: 400, discount: 0, taxable: 400, tax: 34, cgst: 17, sgst: 17, total: 434,
    lines: [
      { id: 'rice', name: 'Rice', hsn: '1006', gstPercent: 5, gross: 200, discount: 0, taxable: 200, tax: 10, net: 210 },
      { id: 'ghee', name: 'Ghee', hsn: '0405', gstPercent: 12, gross: 200, discount: 0, taxable: 200, tax: 24, net: 224 }
    ]
  });
  assert.deepEqual(figures, {
    subtotal: 400, discount: 0, tax: 34, cgst: 17, sgst: 17, total: 434,
    rows: [
      { name: 'Rice', sku: '-', hsn: '1006', qty: 2, price: 100, gstPercent: 5, line: 200, lineTax: 10 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 200, gstPercent: 12, line: 200, lineTax: 24 }
    ]
  });
});

test('FIXED BEHAVIOUR: #1002 SAVE10 discount is applied before GST', function () {
  const items = [
    { id: 'rice', name: 'Rice', price: 250, qty: 2, hsn: '1006', gstRate: 5 },
    { id: 'ghee', name: 'Ghee', price: 250, qty: 2, hsn: '0405', gstRate: 12 }
  ];
  const o = order('1002', items, 'SAVE10');
  const figures = invoice.computeInvoiceFigures(o);
  const totals = pricing.computeTotals(items, 'SAVE10');
  assert.equal(totals.subtotal, 1000);
  assert.equal(totals.discount, 100);
  assert.equal(totals.tax, 76.5);
  assert.equal(totals.total, 976.5);
  assert.equal(figures.subtotal, 1000);
  assert.equal(figures.discount, 100);
  assert.equal(figures.tax, 76.5);
  assert.equal(figures.total, 976.5);
});

test('FIXED BEHAVIOUR: #1004 SAVE10 uses its cap before GST', function () {
  const items = [
    { id: 'rice', name: 'Rice', price: 560, qty: 2, hsn: '1006', gstRate: 5 },
    { id: 'ghee', name: 'Ghee', price: 560, qty: 2, hsn: '0405', gstRate: 12 }
  ];
  const o = order('1004', items, 'SAVE10');
  const figures = invoice.computeInvoiceFigures(o);
  const totals = pricing.computeTotals(items, 'SAVE10');
  assert.equal(totals.subtotal, 2240);
  assert.equal(totals.discount, 150);
  assert.equal(totals.tax, 177.65);
  assert.equal(totals.total, 2267.65);
  assert.equal(figures.subtotal, 2240);
  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 177.65);
  assert.equal(figures.total, 2267.65);
});

test('CURRENT BEHAVIOUR: #1008 all 18% no coupon agrees with checkout totals', function () {
  const items = [
    { id: 'tea', name: 'Tea', price: 400, qty: 1, hsn: '0902', gstRate: 18 },
    { id: 'syrup', name: 'Syrup', price: 600, qty: 1, hsn: '2106', gstRate: 18 }
  ];
  const o = order('1008', items, '');
  const figures = invoice.computeInvoiceFigures(o);
  const totals = pricing.computeTotals(items, '');
  assert.equal(totals.subtotal, 1000);
  assert.equal(totals.tax, 180);
  assert.equal(totals.total, 1180);
  assert.equal(figures.subtotal, 1000);
  assert.equal(figures.discount, 0);
  assert.equal(figures.tax, 180);
  assert.equal(figures.total, 1180);
});

test('FIX TARGET: #1002 invoice matches checkout discount before GST', function () {
  const items = [
    { id: 'rice', name: 'Rice', price: 250, qty: 2, hsn: '1006', gstRate: 5 },
    { id: 'ghee', name: 'Ghee', price: 250, qty: 2, hsn: '0405', gstRate: 12 }
  ];
  const o = order('1002', items, 'SAVE10');
  const figures = invoice.computeInvoiceFigures(o);
  const totals = pricing.computeTotals(items, 'SAVE10');
  assert.equal(figures.subtotal, totals.subtotal);
  assert.equal(figures.discount, totals.discount);
  assert.equal(figures.tax, totals.tax);
  assert.equal(figures.cgst, totals.cgst);
  assert.equal(figures.sgst, totals.sgst);
  assert.equal(figures.total, totals.total);
  assert.deepEqual(figures.rows.map(function (row) { return row.lineTax; }), [22.5, 54]);
});
