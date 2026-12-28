import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CatalogModule } from "../catalog/catalog.module";
import { FavoritesController } from "./favorites.controller";

@Module({
  imports: [AuthModule, CatalogModule],
  controllers: [FavoritesController],
})
export class FavoritesModule {}
