import {Controller, Get} from "@nestjs/common";
import {User} from "./entities/user-otp.entity";
import { getTenantConnection } from "../../tenancy/tenancy.utils";
import {ContextProvider} from "../../../providers/context.provider";
import {Public} from "../../../common/decorators/public.decorator";

@Controller('user-debug')
export class UsersDebugController {
  constructor() {}

  @Get('test')
  @Public()
  findAllTest() {
    console.log('context', ContextProvider.getTenantNameSpace())
    return true
  }

  @Get('a')
  @Public()
  async findAllA(){
    console.log('context', ContextProvider.getTenantNameSpace())
    const conn = await getTenantConnection(ContextProvider.getTenantNameSpace());
    const userRepository = conn.getRepository(User);
    return await userRepository.find();
  }

  @Get('b')
  async findAllB(): Promise<User[]> {
    console.log('context', ContextProvider.getTenantNameSpace())
    const conn = await getTenantConnection(ContextProvider.getTenantNameSpace());
    const userRepository = conn.getRepository(User);
    return userRepository.find();
  }
}
