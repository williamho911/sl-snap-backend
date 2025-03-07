import {Controller, Get} from "@nestjs/common";
import {UsersDebugService} from "./users-debug.service";
import {User} from "./entities/user-otp.entity";

@Controller('user-debug')
export class UsersDebugController {
  constructor(private readonly usersDebugService: UsersDebugService) {
  }

  @Get('')
  async findAll(): Promise<User[]> {
    return await this.usersDebugService.getAll();
  }
}
