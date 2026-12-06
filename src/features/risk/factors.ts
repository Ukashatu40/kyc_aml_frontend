export const FACTOR_KEYS = [
  'productType',
  'transactionAnomaly',
  'jurisdictionalRisk',
  'pepStatus',
  'amlResults',
] as const;

export const FACTOR_LABEL: Record<(typeof FACTOR_KEYS)[number], string> = {
  productType: 'Product type',
  transactionAnomaly: 'Transaction anomalies',
  jurisdictionalRisk: 'Jurisdiction risk',
  pepStatus: 'Politically exposed person',
  amlResults: 'AML screening results',
};
