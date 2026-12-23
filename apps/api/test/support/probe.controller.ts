import { Controller, Get } from '@nestjs/common';

/** Test-only: a route with the default protection (session and confirmed email). */
@Controller('test-probe')
export class ProbeController {
  @Get()
  probe(): { data: { ok: true } } {
    return { data: { ok: true } };
  }
}
