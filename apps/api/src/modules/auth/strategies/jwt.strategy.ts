import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthUser, UserRole } from '@ssm/shared-types';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { AuthEnvSettings } from '../../../config/env.config';
import { User } from '../../users/entities/user.entity';
import { ACCESS_TOKEN_COOKIE } from '../auth.constants';

export interface JwtPayload {
  sub: string;
  uuid: string;
  email: string;
  role: UserRole;
  tokenVersion: number;
}

function extractJwtFromCookieOrHeader(req: Request): string | null {
  const cookieToken = req?.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined;
  if (cookieToken && cookieToken.length > 0) {
    return cookieToken;
  }
  return ExtractJwt.fromAuthHeaderAsBearerToken()(req);
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {
    const auth = configService.getOrThrow<AuthEnvSettings>('auth');
    super({
      jwtFromRequest: extractJwtFromCookieOrHeader,
      ignoreExpiration: false,
      secretOrKey: auth.accessSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
    });

    if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    return {
      id: user.id,
      uuid: user.uuid,
      name: user.name,
      email: user.email,
      role: user.role,
      teamId: user.teamId,
      isActive: user.isActive,
    };
  }
}
