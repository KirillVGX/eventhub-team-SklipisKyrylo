import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Role } from "@prisma/client";
import type { AuthedRequest } from "../../auth/jwt-auth.guard";
import { PrismaService } from "../../prisma/prisma.service";
import { AuthenticationRequired, Forbidden } from "../problem/domain-errors";
import { ROLES_KEY } from "./roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    // страховка на випадок, якщо guard'и переставлять місцями: за замовчуванням — відмовити
    if (!req.user) throw new AuthenticationRequired();

    // Роль береться з бази, а не з токена: зниження прав діє одразу, а не через 15 хвилин.
    // Запит виконується лише на маршрутах з @Roles.
    const user = await this.prisma.user.findUnique({ where: { id: req.user.id }, select: { role: true } });
    if (!user || !required.includes(user.role)) throw new Forbidden();
    req.user.role = user.role;
    return true;
  }
}
