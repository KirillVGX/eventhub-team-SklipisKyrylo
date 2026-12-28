import { Body, Controller, Param, Patch, UseGuards } from "@nestjs/common";
import { Prisma, Role } from "@prisma/client";
import { changeRoleBody, userIdParam } from "@eventhub/contracts";
import { toUserDto } from "../auth/auth.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../common/authz/roles.decorator";
import { RolesGuard } from "../common/authz/roles.guard";
import { UserNotFound } from "../common/problem/domain-errors";
import { createZodDto } from "../common/validation/zod-dto";
import { PrismaService } from "../prisma/prisma.service";

class UserIdParamDto extends createZodDto(userIdParam) {}
class ChangeRoleDto extends createZodDto(changeRoleBody) {}

@Controller("admin/users")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Patch(":userId/role")
  async changeRole(@Param() params: UserIdParamDto, @Body() body: ChangeRoleDto) {
    try {
      const user = await this.prisma.user.update({
        where: { id: params.userId },
        data: { role: body.role.toUpperCase() as Role },
      });
      return toUserDto(user);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
        throw new UserNotFound(params.userId);
      }
      throw err;
    }
  }
}
