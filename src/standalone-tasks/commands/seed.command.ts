import { Command, CommandRunner } from 'nest-commander';
import { SeedService } from '../seed.service';

@Command({
  name: 'seed',
  description: 'Seeders are for setting up initial data.',
})
export class SeedCommand extends CommandRunner {
  constructor(private readonly seedService: SeedService) {
    super();
  }

  async run(): Promise<void> {
    await this.seedService.seedSubscriptionPlans();
  }
}
