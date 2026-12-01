import { getMarket, renderedAt } from "@/lib/market";
import { MarketStrip } from "./market-strip";

/** Today's date (Bikram Sambat and AD), NEPSE, gold, exchange rate and weather. */
export async function MarketBar() {
  const [data, stamp] = await Promise.all([getMarket(), renderedAt()]);
  return <MarketStrip data={data} stamp={stamp} />;
}
