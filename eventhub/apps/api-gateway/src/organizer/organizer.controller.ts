import { Body, Controller, Get, HttpCode, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { EventIdParamDto } from "../catalog/catalog.dto";
import { Roles } from "../common/authz/roles.decorator";
import { RolesGuard } from "../common/authz/roles.guard";
import { CreateEventBodyDto, UpdateEventBodyDto } from "./organizer.dto";
import { OrganizerService } from "./organizer.service";

@Controller("organizer/events")
@UseGuards(JwtAuthGuard, RolesGuard) // порядок важливий: спершу користувач, потім роль
@Roles(Role.ORGANIZER, Role.ADMIN)
export class OrganizerController {
  constructor(private readonly organizer: OrganizerService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.organizer.list(user);
  }

  @Get(":eventId")
  getOne(@CurrentUser() user: AuthUser, @Param() params: EventIdParamDto) {
    return this.organizer.getOne(user, params.eventId);
  }

  @Post()
  @HttpCode(201)
  create(@CurrentUser() user: AuthUser, @Body() body: CreateEventBodyDto) {
    return this.organizer.create(user, body);
  }

  @Patch(":eventId")
  update(@CurrentUser() user: AuthUser, @Param() params: EventIdParamDto, @Body() body: UpdateEventBodyDto) {
    return this.organizer.update(user, params.eventId, body);
  }
}
