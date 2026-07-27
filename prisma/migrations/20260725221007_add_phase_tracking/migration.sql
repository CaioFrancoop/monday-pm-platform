-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "phaseLabel" TEXT,
ADD COLUMN     "phaseOrder" INTEGER;

-- AlterTable
ALTER TABLE "MondayBoardMapping" ADD COLUMN     "phaseBoardId" TEXT;
