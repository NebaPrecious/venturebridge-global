import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { ApiData, MemberView, MeView } from '@vb/shared-types';
import type { Request, Response } from 'express';
import { AllowUnverifiedEmail, CurrentActor, Public } from '../common/auth/decorators';
import type { SessionActor } from '../common/auth/session-actor';
import { AuthService } from './auth.service';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { EmailVerificationService } from './email-verification.service';
import { clearSessionCookie, readOrIssueDeviceId, setSessionCookie } from './session-cookies';
import { SessionService } from './session.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailVerification: EmailVerificationService,
    private readonly sessions: SessionService,
  ) {}

  /** 10 per hour per IP. */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  async signUp(@Body() body: SignUpDto): Promise<ApiData<MemberView>> {
    return { data: await this.authService.signUp(body) };
  }

  @Public()
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  async signIn(
    @Body() body: SignInDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiData<MeView>> {
    const deviceId = readOrIssueDeviceId(req, res);
    const { rawToken, me } = await this.authService.signIn(body, {
      ip: req.ip ?? 'unknown',
      userAgent: req.get('user-agent'),
      deviceId,
    });
    setSessionCookie(res, rawToken);
    return { data: me };
  }

  @AllowUnverifiedEmail()
  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(
    @CurrentActor() actor: SessionActor,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.sessions.revoke(actor.sessionId);
    clearSessionCookie(res);
  }

  @AllowUnverifiedEmail()
  @Post('sign-out-everywhere')
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOutEverywhere(
    @CurrentActor() actor: SessionActor,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.sessions.revokeAllForUser(actor.userId);
    clearSessionCookie(res);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() body: VerifyEmailDto): Promise<ApiData<MemberView>> {
    return { data: await this.emailVerification.verify(body.token) };
  }

  /** Always 204, whether or not anything was sent. 10 per hour per IP. */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('verify-email/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resendVerification(@Body() body: ResendVerificationDto): Promise<void> {
    await this.emailVerification.resend(body.email);
  }
}
