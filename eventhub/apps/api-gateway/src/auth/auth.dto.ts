import { loginBody, registerBody } from "@eventhub/contracts";
import { createZodDto } from "../common/validation/zod-dto";

export class RegisterDto extends createZodDto(registerBody) {}
export class LoginDto extends createZodDto(loginBody) {}
