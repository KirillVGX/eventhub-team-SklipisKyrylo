import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Role } from "@prisma/client";
import type { Request } from "express";
import { AuthenticationRequired } from "../common/problem/domain-errors";
import { env } from "../config/env";

export interface AuthUser {
  id: string;
  role: Role;
}

export type AuthedRequest = Request & { user?: AuthUser };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  // Перевіряються лише підпис і термін дії — без звернення до бази.
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new AuthenticationRequired();
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; role: Role }>(header.slice(7), {
        secret: env.JWT_ACCESS_SECRET,
      });
      req.user = { id: payload.sub, role: payload.role };
      return true;
    } catch {
      // протермінований, підроблений чи пошкоджений — клієнту однаково
      throw new AuthenticationRequired();
    }
  }
}
