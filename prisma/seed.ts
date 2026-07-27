import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";

const DEFAULT_STAGES = ["Diagnóstico", "Coleta de Dados", "Implementação", "Finalização"];

async function main() {
  for (const [index, name] of DEFAULT_STAGES.entries()) {
    await prisma.projectStage.upsert({
      where: { name },
      update: { order: index },
      create: { name, order: index },
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@empresa.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "TrocarSenha123!";

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Administrador",
      email: adminEmail,
      passwordHash,
      role: "ADMINISTRADOR",
    },
  });

  console.log(`Seed concluído. Usuário admin: ${adminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
