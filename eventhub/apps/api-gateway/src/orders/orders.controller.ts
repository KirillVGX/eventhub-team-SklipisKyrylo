import { Body, Controller, Get, Headers, HttpCode, Param, Post, Res, UseGuards } from "@nestjs/common";
import { idempotencyKey, type Order } from "@eventhub/contracts";
import type { Response } from "express";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateOrderBodyDto, OrderIdParamDto } from "./order.dto";
import { OrdersService } from "./orders.service";

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<Order[]> {
    return this.orders.list(user.id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateOrderBodyDto,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Order> {
    // некоректний ключ ігноруємо: ідемпотентність — послуга клієнту, а не умова роботи
    const parsed = idempotencyKey.safeParse(rawKey);
    const { order, replayed } = await this.orders.create(user.id, body, parsed.success ? parsed.data : undefined);
    res.status(replayed ? 200 : 201);
    return order;
  }

  @Get(":orderId")
  getOne(@CurrentUser() user: AuthUser, @Param() params: OrderIdParamDto): Promise<Order> {
    return this.orders.getOne(user.id, params.orderId);
  }

  @Post(":orderId/cancel")
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param() params: OrderIdParamDto): Promise<Order> {
    return this.orders.cancel(user.id, params.orderId);
  }
}
