import { CATEGORY_COLORS } from '@repo/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestClient, uniqueEmail } from '../testing/test-client.js';
import { createDefaultCategories } from './default-categories.js';

const prisma = createTestClient();
const userIds: string[] = [];

async function newUser() {
  const user = await prisma.user.create({
    data: { name: 'Teste', email: uniqueEmail('defaults'), passwordHash: '!' },
  });
  userIds.push(user.id);
  return user.id;
}

const listCategories = (userId: string) =>
  prisma.category.findMany({ where: { userId }, orderBy: { name: 'asc' } });

beforeAll(() => {
  userIds.length = 0;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
});

describe('createDefaultCategories', () => {
  it('cria as 7 categorias de despesa e as 2 de receita, sem pai', async () => {
    const userId = await newUser();
    await createDefaultCategories(prisma, userId);

    const categories = await listCategories(userId);
    const names = (type: 'EXPENSE' | 'INCOME') =>
      categories
        .filter((c) => c.type === type)
        .map((c) => c.name)
        .sort();

    expect(names('EXPENSE')).toEqual(
      ['Alimentação', 'Assinaturas', 'Lazer', 'Moradia', 'Outros', 'Saúde', 'Transporte'].sort(),
    );
    expect(names('INCOME')).toEqual(['Freelas', 'Salário']);
    expect(categories.every((c) => c.parentId === null)).toBe(true);
  });

  it('usa só cores da paleta do design system', async () => {
    const userId = await newUser();
    await createDefaultCategories(prisma, userId);

    const palette = Object.values(CATEGORY_COLORS) as string[];
    for (const category of await listCategories(userId)) {
      expect(palette).toContain(category.color);
    }
  });

  it('permite editar e remover como qualquer outra categoria', async () => {
    const userId = await newUser();
    await createDefaultCategories(prisma, userId);

    const [first, second] = await listCategories(userId);
    await prisma.category.update({ where: { id: first!.id }, data: { name: 'Renomeada' } });
    await prisma.category.delete({ where: { id: second!.id } });

    const names = (await listCategories(userId)).map((c) => c.name);
    expect(names).toContain('Renomeada');
    expect(names).not.toContain(second!.name);
  });

  it('não duplica ao rodar de novo e recria só a que faltar', async () => {
    const userId = await newUser();
    await createDefaultCategories(prisma, userId);
    await createDefaultCategories(prisma, userId);
    expect(await listCategories(userId)).toHaveLength(9);

    await prisma.category.deleteMany({ where: { userId, name: 'Lazer' } });
    await createDefaultCategories(prisma, userId);
    const categories = await listCategories(userId);
    expect(categories).toHaveLength(9);
    expect(categories.filter((c) => c.name === 'Lazer')).toHaveLength(1);
  });

  it('preserva categorias do usuário com outros nomes', async () => {
    const userId = await newUser();
    await prisma.category.create({
      data: { userId, name: 'Pets', type: 'EXPENSE', color: CATEGORY_COLORS.other },
    });
    await createDefaultCategories(prisma, userId);

    const categories = await listCategories(userId);
    expect(categories).toHaveLength(10);
    expect(categories.map((c) => c.name)).toContain('Pets');
  });

  it('não altera as categorias de outro usuário', async () => {
    const userId = await newUser();
    const otherId = await newUser();
    await createDefaultCategories(prisma, userId);

    expect(await listCategories(otherId)).toHaveLength(0);
  });
});
