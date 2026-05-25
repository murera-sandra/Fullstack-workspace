import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateStockInUpdate,
  calculateStockOutUpdate,
} from '../utils/inventoryAdjustments.js';

test('stock-out update keeps same-part edits valid when original quantity is restored first', () => {
  const result = calculateStockOutUpdate({
    currentPartId: 'part-1',
    nextPartId: 'part-1',
    currentPartQuantity: 2,
    nextPartQuantity: 2,
    previousRecordQuantity: 5,
    requestedQuantity: 5,
  });

  assert.equal(result.samePart, true);
  assert.equal(result.currentPartFinalQuantity, 2);
  assert.equal(result.requestedQuantity, 5);
});

test('stock-out update rejects different-part edits when replacement stock is insufficient', () => {
  assert.throws(
    () => calculateStockOutUpdate({
      currentPartId: 'part-1',
      nextPartId: 'part-2',
      currentPartQuantity: 2,
      nextPartQuantity: 1,
      previousRecordQuantity: 5,
      requestedQuantity: 3,
    }),
    /Insufficient stock/
  );
});

test('stock-in update recalculates quantities safely when changing to a different spare part', () => {
  const result = calculateStockInUpdate({
    currentPartId: 'part-1',
    nextPartId: 'part-2',
    currentPartQuantity: 10,
    nextPartQuantity: 4,
    previousRecordQuantity: 3,
    requestedQuantity: 6,
  });

  assert.equal(result.samePart, false);
  assert.equal(result.currentPartFinalQuantity, 7);
  assert.equal(result.nextPartFinalQuantity, 10);
  assert.equal(result.requestedQuantity, 6);
});

test('stock-in update rejects invalid quantities', () => {
  assert.throws(
    () => calculateStockInUpdate({
      currentPartId: 'part-1',
      nextPartId: 'part-1',
      currentPartQuantity: 10,
      nextPartQuantity: 10,
      previousRecordQuantity: 3,
      requestedQuantity: 0,
    }),
    /quantity must be a positive number/
  );
});
