const toNumber = (value) => Number(value);

const ensurePositiveQuantity = (value, fieldName = 'quantity') => {
  const parsed = toNumber(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${fieldName} must be a positive number`);
  }

  return parsed;
};

const sameEntity = (left, right) => String(left) === String(right);

export const calculateStockInUpdate = ({
  currentPartId,
  nextPartId,
  currentPartQuantity,
  nextPartQuantity,
  previousRecordQuantity,
  requestedQuantity,
}) => {
  const parsedRequestedQuantity = ensurePositiveQuantity(requestedQuantity);
  const parsedPreviousQuantity = ensurePositiveQuantity(previousRecordQuantity, 'previous quantity');
  const isSamePart = sameEntity(currentPartId, nextPartId);

  if (isSamePart) {
    const finalQuantity = toNumber(currentPartQuantity) - parsedPreviousQuantity + parsedRequestedQuantity;

    if (finalQuantity < 0) {
      throw new Error('Inventory state is inconsistent for this stock-in update');
    }

    return {
      samePart: true,
      currentPartFinalQuantity: finalQuantity,
      requestedQuantity: parsedRequestedQuantity,
    };
  }

  const currentPartFinalQuantity = toNumber(currentPartQuantity) - parsedPreviousQuantity;
  if (currentPartFinalQuantity < 0) {
    throw new Error('Inventory state is inconsistent for this stock-in update');
  }

  const nextPartFinalQuantity = toNumber(nextPartQuantity) + parsedRequestedQuantity;

  return {
    samePart: false,
    currentPartFinalQuantity,
    nextPartFinalQuantity,
    requestedQuantity: parsedRequestedQuantity,
  };
};

export const calculateStockOutUpdate = ({
  currentPartId,
  nextPartId,
  currentPartQuantity,
  nextPartQuantity,
  previousRecordQuantity,
  requestedQuantity,
}) => {
  const parsedRequestedQuantity = ensurePositiveQuantity(requestedQuantity);
  const parsedPreviousQuantity = ensurePositiveQuantity(previousRecordQuantity, 'previous quantity');
  const isSamePart = sameEntity(currentPartId, nextPartId);

  if (isSamePart) {
    const availableQuantity = toNumber(currentPartQuantity) + parsedPreviousQuantity;

    if (availableQuantity < parsedRequestedQuantity) {
      throw new Error('Insufficient stock');
    }

    return {
      samePart: true,
      currentPartFinalQuantity: availableQuantity - parsedRequestedQuantity,
      requestedQuantity: parsedRequestedQuantity,
    };
  }

  if (toNumber(nextPartQuantity) < parsedRequestedQuantity) {
    throw new Error('Insufficient stock');
  }

  return {
    samePart: false,
    currentPartFinalQuantity: toNumber(currentPartQuantity) + parsedPreviousQuantity,
    nextPartFinalQuantity: toNumber(nextPartQuantity) - parsedRequestedQuantity,
    requestedQuantity: parsedRequestedQuantity,
  };
};

export const ensurePositiveValue = ensurePositiveQuantity;
