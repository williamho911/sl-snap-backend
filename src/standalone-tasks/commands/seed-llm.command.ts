import { Command, CommandRunner, Option } from 'nest-commander';
import { SeedService } from '../seed.service';

interface SeedLLMOptions {
  tenant: string;
}

@Command({
  name: 'seed-llm',
  description: 'Seed LLM models for a specific tenant.',
})
export class SeedLLMCommand extends CommandRunner {
  constructor(private readonly seedService: SeedService) {
    super();
  }

  async run(_passedParam: string[], options: SeedLLMOptions): Promise<void> {
    if (!options.tenant) {
      console.error('Please provide tenant ID using --tenant option');
      process.exit(1);
    }

    console.log(`Seeding LLM models for tenant: ${options.tenant}`);
    await this.seedService.seedLLMModels(options.tenant);
    console.log('LLM models seeding completed successfully');
  }

  @Option({
    flags: '-t, --tenant <tenant>',
    description: 'Tenant ID to seed LLM models for',
    required: true,
  })
  parseTenant(val: string): string {
    return val;
  }
}
