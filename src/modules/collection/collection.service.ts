import { HttpError } from '../../errors';
import { CARDS, PACK, rollPack, STARTER_IDS } from '../../game/data';
import { prisma } from '../../prisma';

// conta nova (ou antiga, na primeira vez): 2 cópias de cada carta inicial; o pacote grátis vem do padrão freePacks = 1
export async function ensureStarter(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { starterGranted: true } });
  if (!u || u.starterGranted) return;
  await prisma.$transaction([
    ...STARTER_IDS.map((cardId) => prisma.userCard.upsert({
      where: { userId_cardId: { userId, cardId } }, create: { userId, cardId, quantity: 2 }, update: { quantity: { increment: 2 } },
    })),
    prisma.user.update({ where: { id: userId }, data: { starterGranted: true } }),
  ]);
}

export async function getCollection(userId: string) {
  await ensureStarter(userId);
  const [u, rows] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { gold: true, rubies: true, freePacks: true } }),
    prisma.userCard.findMany({ where: { userId } }),
  ]);
  return { gold: u?.gold ?? 0, rubies: u?.rubies ?? 0, freePacks: u?.freePacks ?? 0, cards: Object.fromEntries(rows.map((r) => [r.cardId, r.quantity])) as Record<string, number> };
}

// confere se o jogador tem cópias suficientes de cada carta do deck
export async function checkOwned(userId: string, cards: string[]) {
  const owned = (await getCollection(userId)).cards;
  const count: Record<string, number> = {};
  for (const id of cards) count[id] = (count[id] ?? 0) + 1;
  for (const [id, n] of Object.entries(count)) {
    if ((owned[id] ?? 0) < n) throw new HttpError(400, 'deck.notOwned', { owned: owned[id] ?? 0, card: CARDS.find((c) => c.id === id)?.name ?? id });
  }
}

export async function openPack(userId: string, currency: unknown) {
  await ensureStarter(userId);
  const cost = currency === 'gold' ? { gold: { gte: PACK.gold } } : currency === 'rubies' ? { rubies: { gte: PACK.rubies } } : { freePacks: { gte: 1 } };
  const pay = currency === 'gold' ? { gold: { decrement: PACK.gold } } : currency === 'rubies' ? { rubies: { decrement: PACK.rubies } } : { freePacks: { decrement: 1 } };
  const cards = rollPack();
  await prisma.$transaction(async (tx) => {
    // só desconta se ainda tiver saldo (evita gastar duas vezes com cliques rápidos)
    const r = await tx.user.updateMany({ where: { id: userId, ...cost }, data: pay });
    if (!r.count) throw new HttpError(409, currency === 'gold' ? 'shop.noGold' : currency === 'rubies' ? 'shop.noRubies' : 'shop.noFree');
    for (const cardId of cards) {
      await tx.userCard.upsert({ where: { userId_cardId: { userId, cardId } }, create: { userId, cardId, quantity: 1 }, update: { quantity: { increment: 1 } } });
    }
  });
  return { pulled: cards, ...(await getCollection(userId)) };
}
