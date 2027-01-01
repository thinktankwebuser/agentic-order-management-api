import Fastify, { type FastifyServerOptions } from 'fastify';
import swagger from '@fastify/swagger';
import { createOrder } from './orders.js';
import { InMemoryOrderRepository, type OrderRepository } from './repository.js';
import {
  createOrderSchema,
  orderSchema,
  orderListSchema,
  orderListQuerySchema,
  orderSummaryQuerySchema,
  orderSummarySchema,
  orderParamsSchema,
  errorSchema,
  type CreateOrder,
  type OrderListQuery,
  type OrderParams,
} from './schemas.js';

interface AppOptions {
  repository?: OrderRepository;
  logger?: FastifyServerOptions['logger'];
}

export async function buildApp(options: AppOptions = {}) {
  const repository = options.repository ?? new InMemoryOrderRepository();
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 64 * 1024,
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });

  await app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: { title: 'Order Management API', version: '0.1.0' },
    },
  });

  app.setErrorHandler((error, request, reply) => {
    const statusCode =
      error instanceof Error &&
      'statusCode' in error &&
      typeof error.statusCode === 'number'
        ? error.statusCode
        : 500;
    if (statusCode >= 500) {
      request.log.error({ err: error }, 'Request failed');
      return reply.code(500).send({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'An unexpected error occurred',
      });
    }
    return reply.send(error);
  });

  app.get(
    '/health',
    {
      schema: {
        operationId: 'getHealth',
        response: {
          200: {
            type: 'object',
            required: ['status'],
            properties: { status: { type: 'string', enum: ['ok'] } },
          },
        },
      },
    },
    (_request, reply) => reply.send({ status: 'ok' }),
  );

  app.post<{ Body: CreateOrder }>(
    '/orders',
    {
      schema: {
        operationId: 'createOrder',
        body: createOrderSchema,
        response: {
          201: orderSchema,
          400: errorSchema,
          413: errorSchema,
          415: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const order = createOrder(request.body);
      await repository.save(order);
      return reply
        .code(201)
        .header('Location', `/orders/${order.id}`)
        .send(order);
    },
  );

  app.get(
    '/orders/summary',
    {
      schema: {
        operationId: 'getOrderSummary',
        querystring: orderSummaryQuerySchema,
        response: {
          200: orderSummarySchema,
          400: errorSchema,
          500: errorSchema,
        },
      },
    },
    async () => {
      const counts = { PENDING: 0, SHIPPED: 0, CANCELLED: 0 };
      for (const order of await repository.findAll()) {
        counts[order.status]++;
      }
      return { counts };
    },
  );

  app.get<{ Querystring: OrderListQuery }>(
    '/orders',
    {
      schema: {
        operationId: 'listOrders',
        querystring: orderListQuerySchema,
        response: {
          200: orderListSchema,
          400: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request) => {
      const orders = await repository.findAll();
      const { status } = request.query;
      return {
        orders: status
          ? orders.filter((order) => order.status === status)
          : orders,
      };
    },
  );

  app.get<{ Params: OrderParams }>(
    '/orders/:id',
    {
      schema: {
        operationId: 'getOrder',
        params: orderParamsSchema,
        response: {
          200: orderSchema,
          400: errorSchema,
          404: errorSchema,
          500: errorSchema,
        },
      },
    },
    async (request, reply) => {
      const order = await repository.findById(request.params.id.toLowerCase());
      if (!order) {
        return reply.code(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Order not found',
        });
      }
      return order;
    },
  );

  app.post<{ Params: OrderParams }>(
    '/orders/:id/cancel',
    {
      schema: {
        operationId: 'cancelOrder',
        params: orderParamsSchema,
        response: {
          200: orderSchema,
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          500: errorSchema,
        },
      },
      onRequest: async (request, reply) => {
        let hasBody = Number(request.headers['content-length'] ?? 0) > 0;
        if (!hasBody && request.headers['transfer-encoding'] !== undefined) {
          for await (const chunk of request.raw.iterator({
            destroyOnReturn: false,
          })) {
            if ((chunk as Buffer).length > 0) {
              hasBody = true;
              break;
            }
          }
        }
        if (hasBody) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Cancellation requests must not include a body',
          });
        }
        delete request.raw.headers['transfer-encoding'];
        delete request.raw.headers['content-type'];
      },
      preValidation: async (request, reply) => {
        if (request.body !== undefined) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Cancellation requests must not include a body',
          });
        }
        if (Object.keys(request.query as object).length > 0) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Cancellation requests must not include query parameters',
          });
        }
      },
    },
    async (request, reply) => {
      const order = await repository.cancelById(request.params.id);
      if (!order) {
        return reply.code(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Order not found',
        });
      }
      if (order.status === 'SHIPPED') {
        return reply.code(409).send({
          statusCode: 409,
          error: 'Conflict',
          message: 'A shipped order cannot be cancelled',
        });
      }
      return order;
    },
  );

  app.post<{ Params: OrderParams }>(
    '/orders/:id/ship',
    {
      schema: {
        operationId: 'shipOrder',
        params: orderParamsSchema,
        response: {
          200: orderSchema,
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          500: errorSchema,
        },
      },
      onRequest: async (request, reply) => {
        let hasBody = Number(request.headers['content-length'] ?? 0) > 0;
        if (!hasBody && request.headers['transfer-encoding'] !== undefined) {
          for await (const chunk of request.raw.iterator({
            destroyOnReturn: false,
          })) {
            if ((chunk as Buffer).length > 0) {
              hasBody = true;
              break;
            }
          }
        }
        if (hasBody) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Shipping requests must not include a body',
          });
        }
        delete request.raw.headers['transfer-encoding'];
        delete request.raw.headers['content-type'];
      },
      preValidation: async (request, reply) => {
        if (request.body !== undefined) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Shipping requests must not include a body',
          });
        }
        if (Object.keys(request.query as object).length > 0) {
          return reply.code(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Shipping requests must not include query parameters',
          });
        }
      },
    },
    async (request, reply) => {
      const order = await repository.shipById(request.params.id);
      if (!order) {
        return reply.code(404).send({
          statusCode: 404,
          error: 'Not Found',
          message: 'Order not found',
        });
      }
      if (order.status === 'CANCELLED') {
        return reply.code(409).send({
          statusCode: 409,
          error: 'Conflict',
          message: 'A cancelled order cannot be shipped',
        });
      }
      return order;
    },
  );

  app.get('/openapi.json', { schema: { hide: true } }, (_request, reply) =>
    reply.send(app.swagger()),
  );
  return app;
}
