import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  /** Domaines internes (.local, etc.) : pas d’exigence TLD publique */
  @IsEmail({ require_tld: false })
  email!: string;

  @IsString()
  @MinLength(4)
  password!: string;
}
