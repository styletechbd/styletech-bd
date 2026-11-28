ALTER TABLE "LandingPage"
ADD COLUMN "productId" TEXT;

CREATE INDEX "LandingPage_productId_idx"
ON "LandingPage"("productId");

ALTER TABLE "LandingPage"
ADD CONSTRAINT "LandingPage_productId_fkey"
FOREIGN KEY ("productId")
REFERENCES "Product"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;