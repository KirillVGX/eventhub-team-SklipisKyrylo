import { Controller, Delete, Get, Headers, HttpCode, InternalServerErrorException, Param, Put } from "@nestjs/common";
import { EventIdParamDto } from "../catalog/catalog.dto";
import { CatalogService } from "../catalog/catalog.service";
import { AuthenticationRequired } from "../common/problem/domain-errors";
import { env } from "../config/env";

function ownerFrom(authorization: string | undefined): string {
  const token = authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new AuthenticationRequired();
  return token;
}

function failIfAsked(): void {
  if (env.FAVORITES_FAIL === "1") throw new InternalServerErrorException("Не вдалося зберегти обране");
}

@Controller("favorites")
export class FavoritesController {
  // домашнє завдання: обране зберігається в пам'яті
  private readonly favorites = new Map<string, Set<string>>();

  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list(@Headers("authorization") auth?: string): { eventIds: string[] } {
    return { eventIds: [...(this.favorites.get(ownerFrom(auth)) ?? [])] };
  }

  @Put(":eventId")
  @HttpCode(204)
  async add(@Param() params: EventIdParamDto, @Headers("authorization") auth?: string): Promise<void> {
    const owner = ownerFrom(auth);
    failIfAsked();
    await this.catalog.getOne(params.eventId);
    const set = this.favorites.get(owner) ?? new Set<string>();
    this.favorites.set(owner, set.add(params.eventId));
  }

  @Delete(":eventId")
  @HttpCode(204)
  remove(@Param() params: EventIdParamDto, @Headers("authorization") auth?: string): void {
    const owner = ownerFrom(auth);
    failIfAsked();
    this.favorites.get(owner)?.delete(params.eventId);
  }
}
