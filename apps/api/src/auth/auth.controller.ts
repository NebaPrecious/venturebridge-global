import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import type { ApiData, MemberView } from '@vb/shared-types';
import { AuthService } from './auth.service';
import { SignUpDto } from './dto/sign-up.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  async signUp(@Body() body: SignUpDto): Promise<ApiData<MemberView>> {
    return { data: await this.authService.signUp(body) };
  }
}
