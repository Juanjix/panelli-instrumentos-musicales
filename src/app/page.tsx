import { homeBlocks } from "@/data/mock/merchandising";
import { getCatalog } from "@/repositories";
import { HomeBlockView } from "@/components/home/blocks";

export default async function HomePage() {
  const catalog = getCatalog();
  const [products, brands] = await Promise.all([catalog.listProducts(), catalog.listBrands()]);
  return (
    <>
      {homeBlocks.map((block, i) => (
        <HomeBlockView key={`${block.type}-${i}`} block={block} index={i} ctx={{ products, brands }} />
      ))}
    </>
  );
}
