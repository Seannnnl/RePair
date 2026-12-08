import { RecyclingMap } from "@/components/recycling-map";
import { parseMapParams } from "@/lib/map-labels";

// /map?types=…&accepts=…&lat=…&lng=…  (build links with mapUrl() in lib/contracts.ts)
export default async function MapPage({ searchParams }: PageProps<"/map">) {
  const raw = await searchParams;
  const first = (name: string) => {
    const value = raw[name];
    return (Array.isArray(value) ? value[0] : value) ?? null;
  };
  const initial = parseMapParams({ get: first });

  // A new link from the chat remounts the map with the new filters.
  return <RecyclingMap key={JSON.stringify(initial)} initial={initial} />;
}
