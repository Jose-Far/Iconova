import type { ImporterAdapter } from "@/lib/importers/types";
import { ThreeDEmojiAssetsAdapter } from "./3d-emoji-assets";
import { ThreeDIconsAdapter } from "./3dicons";
import { IconDbAdapter } from "./icon-db";
import { IconifyAdapter } from "./iconify";
import { IconsoukSoft3DAdapter } from "./iconsouk-soft-3d";
import { JolloficonsAdapter } from "./jolloficons";
import { UiIconsHubAdapter } from "./ui-icons-hub";

export const IMPORTER_ADAPTERS: ImporterAdapter[] = [
  new IconifyAdapter(),
  new IconDbAdapter(),
  new UiIconsHubAdapter(),
  new ThreeDIconsAdapter(),
  new IconsoukSoft3DAdapter(),
  new JolloficonsAdapter(),
  new ThreeDEmojiAssetsAdapter(),
];

export function getImporterAdapter(id: string): ImporterAdapter | undefined {
  return IMPORTER_ADAPTERS.find((adapter) => adapter.id === id);
}
