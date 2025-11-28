import { getTenantConnection } from '../modules/tenancy/tenancy.utils';
import * as dotenv from 'dotenv';
import * as process from 'process';
import { RoleName } from '../modules/tenant/user/users.constant';
import { User } from '../modules/tenant/user/entities/user-otp.entity';

// main function invocation
createSuperUser().catch((err) => {
  throw err;
});

async function createSuperUser() {
  // load environment variables from .env (if present)
  dotenv.config();

  // Allow customizing tenant / email / password via env vars for local/dev convenience
  const schemaName = process.env.DEFAULT_TENANT || 'cmrs';
  const email = process.env.SUPERUSER_EMAIL || `stephen+cmrs@oozou.com`;
  const password = process.env.SUPERUSER_PASSWORD || `Abc12345!`;

  const tenantedConnection = await getTenantConnection(schemaName);
  await tenantedConnection.runMigrations();
  const _userRepo = tenantedConnection.getRepository(User);
  const existingUser = await _userRepo.findOne({ where: { email } });

  if (existingUser) {
    console.warn(`\nUser "${existingUser.email}" already exists.`);

    process.exit(0);
  }

  const newUser = _userRepo.create({
    email,
    role: RoleName.Superuser,
    isEmailConfirmed: true,
  });
  await newUser.setPassword(password);

  const user = await _userRepo.save(newUser);

  console.log(`\nUser "${user.email}" has been created.`);

  await tenantedConnection.destroy();
  process.exit(0);
}
