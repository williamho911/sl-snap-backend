import {Injectable} from "@nestjs/common";
import {InjectRepository} from "@nestjs/typeorm";
import {User} from "./entities/user-otp.entity";
import {Repository} from "typeorm";

@Injectable()
export class UsersDebugService {
  constructor(@InjectRepository(User)
              private userRepo: Repository<User>) {
  }

  async getAll() {
    return await this.userRepo.find();
  }
}
