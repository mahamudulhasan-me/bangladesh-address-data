export type AdminType = "division" | "district" | "upazila" | "city_corporation";

export interface AdminUnit {
  /** BBS code, e.g. "BD55320024" for Gaibandha Sadar upazila. */
  id: string;
  /** HDX COD P-code, e.g. "BGD.007.003.002". */
  pcode: string;
  type: AdminType;
  admin_level: 1 | 2 | 3;
  name_en: string;
  name_bn: string;
  /** Name slug; not unique on its own for upazilas (e.g. four Kaliganj). */
  slug: string;
  /** Unique slug path, e.g. "rangpur/gaibandha/gobindaganj". */
  path: string;
  parent_id: string | null;
  division_id?: string;
  district_id?: string;
  /** Reference point, not an official centroid. */
  latitude: number;
  longitude: number;
  area_sqkm: number;
}

export interface AddressRow {
  division_id: string;
  division_en: string;
  division_bn: string;
  district_id: string;
  district_en: string;
  district_bn: string;
  adm3_id: string;
  adm3_type: "upazila" | "city_corporation";
  adm3_en: string;
  adm3_bn: string;
  path: string;
  latitude: number;
  longitude: number;
}

export interface DistrictNode extends AdminUnit {
  upazilas: AdminUnit[];
  city_corporations: AdminUnit[];
}

export interface DivisionNode extends AdminUnit {
  districts: DistrictNode[];
}

export const divisions: AdminUnit[];
export const districts: AdminUnit[];
export const upazilas: AdminUnit[];
export const cityCorporations: AdminUnit[];
export const addresses: AddressRow[];
export const hierarchy: DivisionNode[];
export const metadata: Record<string, unknown>;
export const all: AdminUnit[];

export function getById(id: string): AdminUnit | null;
export function childrenOf(id: string): AdminUnit[];
export function normalize(value: string): string;
export function search(
  query: string,
  options?: { limit?: number; types?: AdminType[] | null }
): AdminUnit[];
