import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import type { ApiData, MemberView } from '@vb/shared-types';
import { AuthService } from './auth.service';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { EmailVerificationService } from './email-verification.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailVerification: EmailVerificationService,
  ) {}

  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  async signUp(@Body() body: SignUpDto): Promise<ApiData<MemberView>> {
    return { data: await this.authService.signUp(body) };
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() body: VerifyEmailDto): Promise<ApiData<MemberView>> {
    return { data: await this.emailVerification.verify(body.token) };
  }

  /** Always 204, whether or not anything was sent. */
  @Post('verify-email/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resendVerification(@Body() body: ResendVerificationDto): Promise<void> {
    await this.emailVerification.resend(body.email);
  }
}
