-- Renomeia em vez de recriar: o SQL gerado pelo Prisma apagaria os orçamentos
ALTER TABLE "budgets" RENAME COLUMN "start_month" TO "month";

ALTER INDEX "budgets_user_id_category_id_start_month_key" RENAME TO "budgets_user_id_category_id_month_key";
