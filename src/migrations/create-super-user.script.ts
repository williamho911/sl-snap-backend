import { getTenantConnection } from '../modules/tenancy/tenancy.utils';
import * as process from 'process';
import { RoleName } from '../modules/tenant/user/users.constant';
import { User } from '../modules/tenant/user/entities/user-otp.entity';

// main function invocation
createSuperUser().catch((err) => {
  throw err;
});

async function createSuperUser() {
  const schemaName = `cmrs`;

  const tenantedConnection = await getTenantConnection(schemaName);
  await tenantedConnection.runMigrations();
  const _userRepo = tenantedConnection.getRepository(User);
  const existingUser = await _userRepo.findOne({
    where: { email: `stephen+cmrs@oozou.com` },
  });

  if (existingUser) {
    console.warn(`\nUser "${existingUser.email}" already exists.`);

    process.exit(0);
  }

  const newUser = _userRepo.create({
    email: `stephen+cmrs@oozou.com`,
    role: RoleName.Superuser,
    isEmailConfirmed: true,
  });
  await newUser.setPassword(`Abc12345!`);

  const user = await _userRepo.save(newUser);

  console.log(`\nUser "${user.email}" has been created.`);

  await tenantedConnection.destroy();
  process.exit(0);
}
