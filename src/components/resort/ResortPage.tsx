import type { ComponentType } from "react";
import { CollectPin } from "@/components/collection/CollectPin";
import { Footer } from "@/components/shell/Footer";
import terrains from "@/data/resort-terrain.json";
import { getModel } from "@/data/satellite";
import { getSkipass } from "@/data/skipass";
import type { Resort, ResortContent, ResortPhoto, ResortTerrain } from "@/data/types";
import { Credits } from "./credits/Credits";
import { layoutOf, type LayoutName, type Palette } from "./layouts/assign";
import { Cartolina } from "./layouts/cartolina/Cartolina";
import { Gara } from "./layouts/gara/Gara";
import { Giornale } from "./layouts/giornale/Giornale";
import { Poster } from "./layouts/poster/Poster";
import { Topografia } from "./layouts/topografia/Topografia";
import type { LayoutProps } from "./layouts/types";
import { Vetta } from "./layouts/vetta/Vetta";
import { LiveLoader } from "./live/LiveLoader";
import { NextStop } from "./next-stop/NextStop";
import styles from "./resort.module.css";
import { drawRelief, drawRidges } from "./shared/drawRelief";
import { ReliefSprite } from "./shared/Relief";
import { runFacts } from "./shared/runFacts";
import { ScrollRefresh } from "./shared/ScrollRefresh";
import type { SectionId } from "./shared/sections";
import { cssVars } from "./shared/theme";
import { SubNav } from "./subnav/SubNav";
import { Around, type AroundStop } from "./tail/Around";

const terrainMap = terrains as unknown as Record<string, ResortTerrain>;

const VIEWS: Record<LayoutName, { Layout: ComponentType<LayoutProps>; sections: readonly SectionId[] }> = {
  vetta: { Layout: Vetta, sections: ["benvenuti", "neve", "storie", "skipass"] },
  poster: { Layout: Poster, sections: ["benvenuti", "storie", "neve", "modello", "skipass"] },
  giornale: { Layout: Giornale, sections: ["benvenuti", "neve", "modello", "storie", "skipass"] },
  topografia: { Layout: Topografia, sections: ["benvenuti", "neve", "storie", "skipass"] },
  cartolina: { Layout: Cartolina, sections: ["benvenuti", "modello", "storie", "neve", "skipass"] },
  gara: { Layout: Gara, sections: ["benvenuti", "neve", "storie", "skipass"] },
};

interface ResortPageProps {
  resort: Resort;
  content: ResortContent;
  terrain: ResortTerrain;
  photos: ResortPhoto[];
  nearby: AroundStop[];
  next: Resort;
}

function paletteVars(palette: Palette) {
  return cssVars({
    "--p-carta": palette.paper,
    "--p-inchiostro": palette.ink,
    "--p-tinta": palette.tint,
    "--p-su-tinta": palette.onTint,
    "--p-accento": palette.accent,
    "--p-su-accento": palette.onAccent,
    "--p-linea": `color-mix(in oklab, ${palette.ink} 22%, transparent)`,
    // Creste e curve disegnate dal rilievo prendono i colori della pagina.
    "--campo": palette.tint,
    "--su-campo": palette.onTint,
  });
}

async function ridgesOf(slug: string): Promise<string[]> {
  const terrain = terrainMap[slug];
  if (!terrain) {
    return [];
  }
  return drawRidges(terrain);
}

export async function ResortPage({ resort, content, terrain, photos, nearby, next }: ResortPageProps) {
  const [drawing, nextRidges] = await Promise.all([drawRelief(terrain), ridgesOf(next.slug)]);
  const { layout, palette } = layoutOf(resort.slug);
  const { Layout, sections } = VIEWS[layout];
  const model = getModel(resort.slug);
  const credited = [...photos, ...nearby.flatMap(({ photo }) => photo ?? [])];

  return (
    <div className={styles.page} data-layout={layout} style={paletteVars(palette)}>
      <LiveLoader />
      <ReliefSprite drawing={drawing} />
      <SubNav slug={resort.slug} name={resort.short} photo={photos[0]} sections={sections} />
      <Layout
        resort={resort}
        content={content}
        photos={photos}
        model={model}
        run={runFacts(model)}
        skipass={getSkipass(resort.slug)}
        palette={palette}
        ridgeCount={drawing.ridges.length}
      />
      <Around stops={nearby} />
      <CollectPin resort={resort} />
      <Credits photos={credited} sources={content.sources} />
      <NextStop resort={next} palette={layoutOf(next.slug).palette} ridges={nextRidges} />
      <Footer />
      <ScrollRefresh />
    </div>
  );
}
