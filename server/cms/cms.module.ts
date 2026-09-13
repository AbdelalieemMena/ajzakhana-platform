import { Module } from "@nestjs/common";
import { CmsAuthGuard, CmsController } from "./cms.controller";

@Module({
  controllers: [CmsController],
  providers: [CmsAuthGuard],
})
export class CmsModule {}
