import { orderCreate, orderIdParam } from "@eventhub/contracts";
import { createZodDto } from "../common/validation/zod-dto";

export class OrderCreateDto extends createZodDto(orderCreate) {}
export class OrderIdParamDto extends createZodDto(orderIdParam) {}
