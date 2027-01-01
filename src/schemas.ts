import type { FromSchema } from 'json-schema-to-ts';

const itemSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['sku', 'quantity'],
  properties: {
    sku: { type: 'string', minLength: 1, maxLength: 128, pattern: '\\S' },
    quantity: { type: 'integer', minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
  },
} as const;

export const createOrderSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: { type: 'array', minItems: 1, maxItems: 100, items: itemSchema },
  },
} as const;

export const orderSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'items', 'status', 'createdAt'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    items: createOrderSchema.properties.items,
    status: { type: 'string', enum: ['PENDING', 'CANCELLED', 'SHIPPED'] },
    createdAt: { type: 'string', format: 'date-time' },
  },
} as const;

export const orderListSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['orders'],
  properties: { orders: { type: 'array', items: orderSchema } },
} as const;

export const orderSummarySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['counts'],
  properties: {
    counts: {
      type: 'object',
      additionalProperties: false,
      required: ['PENDING', 'SHIPPED', 'CANCELLED'],
      properties: {
        PENDING: { type: 'integer', minimum: 0 },
        SHIPPED: { type: 'integer', minimum: 0 },
        CANCELLED: { type: 'integer', minimum: 0 },
      },
    },
  },
} as const;

export const orderListQuerySchema = {
  type: 'object',
  additionalProperties: false,
  properties: { status: orderSchema.properties.status },
} as const;

export const orderSummaryQuerySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {},
} as const;

export const orderParamsSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid' } },
} as const;

export const errorSchema = {
  type: 'object',
  required: ['statusCode', 'error', 'message'],
  properties: {
    statusCode: { type: 'integer' },
    error: { type: 'string' },
    message: { type: 'string' },
  },
} as const;

export type CreateOrder = FromSchema<typeof createOrderSchema>;
export type Order = FromSchema<typeof orderSchema>;
export type OrderListQuery = FromSchema<typeof orderListQuerySchema>;
export type OrderParams = FromSchema<typeof orderParamsSchema>;
