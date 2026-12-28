import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from "@nestjs/common";
import type { Order } from "@eventhub/contracts";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { OrderCreateDto, OrderIdParamDto } from "./order.dto";
import { OrdersService } from "./orders.service";

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: OrderCreateDto): Promise<Order> {
    return this.orders.create(user.id, body);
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
