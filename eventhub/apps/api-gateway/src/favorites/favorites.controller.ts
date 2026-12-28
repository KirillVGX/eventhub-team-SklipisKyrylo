import { Controller, Delete, Get, HttpCode, InternalServerErrorException, Param, Put, UseGuards } from "@nestjs/common";
import { EventIdParamDto } from "../catalog/catalog.dto";
import { CatalogService } from "../catalog/catalog.service";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { env } from "../config/env";

function failIfAsked(): void {
  if (env.FAVORITES_FAIL === "1") throw new InternalServerErrorException("Не вдалося зберегти обране");
}

@Controller("favorites")
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  // домашнє завдання: обране зберігається в пам'яті
  private readonly favorites = new Map<string, Set<string>>();

  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): { eventIds: string[] } {
    return { eventIds: [...(this.favorites.get(user.id) ?? [])] };
  }

  @Put(":eventId")
  @HttpCode(204)
  async add(@Param() params: EventIdParamDto, @CurrentUser() user: AuthUser): Promise<void> {
    const owner = user.id;
    failIfAsked();
    await this.catalog.getOne(params.eventId);
    const set = this.favorites.get(owner) ?? new Set<string>();
    this.favorites.set(owner, set.add(params.eventId));
  }

  @Delete(":eventId")
  @HttpCode(204)
  remove(@Param() params: EventIdParamDto, @CurrentUser() user: AuthUser): void {
    const owner = user.id;
    failIfAsked();
    this.favorites.get(owner)?.delete(params.eventId);
  }
}
