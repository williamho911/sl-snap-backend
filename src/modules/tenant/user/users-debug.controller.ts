import {Controller, Get} from "@nestjs/common";
import {User} from "./entities/user-otp.entity";
import { getTenantConnection } from "../../tenancy/tenancy.utils";
import {ContextProvider} from "../../../providers/context.provider";

@Controller('user-debug')
export class UsersDebugController {
  constructor() {}

  @Get('test')
  findAllTest() {
    console.log('context', ContextProvider.getTenantNameSpace())
    return true
  }

  @Get('a')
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
