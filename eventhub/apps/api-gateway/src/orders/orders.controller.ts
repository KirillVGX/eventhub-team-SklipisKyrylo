import { Body, Controller, Get, Headers, HttpCode, Param, Post } from "@nestjs/common";
import type { Order } from "@eventhub/contracts";
import { AuthenticationRequired } from "../common/problem/domain-errors";
import { OrderCreateDto, OrderIdParamDto } from "./order.dto";
import { OrdersService } from "./orders.service";

// Заглушка автентифікації: значення Bearer-токена вважається ідентифікатором
// покупця. Справжня перевірка токена з'явиться пізніше.
function ownerFrom(authorization: string | undefined): string {
  const token = authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new AuthenticationRequired();
  return token;
}

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@Headers("authorization") auth: string | undefined, @Body() body: OrderCreateDto): Promise<Order> {
    return this.orders.create(ownerFrom(auth), body);
  }

  @Get(":orderId")
  getOne(@Headers("authorization") auth: string | undefined, @Param() params: OrderIdParamDto): Promise<Order> {
    return this.orders.getOne(ownerFrom(auth), params.orderId);
  }

  @Post(":orderId/cancel")
  @HttpCode(200)
  cancel(@Headers("authorization") auth: string | undefined, @Param() params: OrderIdParamDto): Promise<Order> {
    return this.orders.cancel(ownerFrom(auth), params.orderId);
  }
}
