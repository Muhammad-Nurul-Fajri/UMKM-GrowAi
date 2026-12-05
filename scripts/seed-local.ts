import { resetStoreForTests } from '../src/lib/server/store';

const state = resetStoreForTests();
console.log(
  `Seeded local store: ${state.businesses.length} businesses, ${state.products.length} products, ${state.transactions.length} transactions, ${state.recommendations.length} recommendations.`
);
