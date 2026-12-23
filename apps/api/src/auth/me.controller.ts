import { Controller, Get } from '@nestjs/common';
import type { ApiData, MeView } from '@vb/shared-types';
import { AllowUnverifiedEmail, CurrentActor } from '../common/auth/decorators';
import type { SessionActor } from '../common/auth/session-actor';
import { MeService } from './me.service';

@Controller('me')
export class MeController {
  constructor(private readonly meService: MeService) {}

  @AllowUnverifiedEmail()
  @Get()
  async getMe(@CurrentActor() actor: SessionActor): Promise<ApiData<MeView>> {
    return { data: await this.meService.getMe(actor) };
  }
}
