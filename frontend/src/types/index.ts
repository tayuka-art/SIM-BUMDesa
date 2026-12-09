export type UserRole = 
  | 'admin' 
  | 'direktur' 
  | 'bendahara' 
  | 'petugas_pasar' 
  | 'pengelola_pangan' 
  | 'pengawas';

export interface User {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: UserRole;
  roleDisplayName: string;
  organizationId: string;
  organizationName?: string;
  villageName?: string;
  businessUnitId?: string | null;
  businessUnitName?: string | null;
}

export interface Organization {
  id: string;
  name: string;
  organization_code: string;
  village_name: string;
  district_name?: string;
  regency_name?: string;
  province_name?: string;
  legal_identity_number?: string;
  address?: string;
  phone?: string;
  email?: string;
  leader_name?: string;
  logo_bumdes_url?: string;
  logo_desa_url?: string;
  theme_color?: string;
  theme_mode?: string;

  // Struktur Kepengurusan BUMDesa (Struktural Pengurus Resmi)
  director_name?: string;
  director_title?: string;
  director_nik?: string;
  director_phone?: string;
  director_sk?: string;

  secretary_name?: string;
  secretary_title?: string;
  secretary_nik?: string;
  secretary_phone?: string;

  treasurer_name?: string;
  treasurer_title?: string;
  treasurer_nik?: string;
  treasurer_phone?: string;
  treasurer_reg_no?: string;

  advisor_name?: string;
  advisor_title?: string;

  supervisor_name?: string;
  supervisor_title?: string;
}

export interface BusinessUnit {
  id: string;
  code: string;
  name: string;
  unit_type: 'pasar' | 'peternakan' | 'pertanian' | 'perikanan' | 'perdagangan' | 'jasa' | 'pariwisata' | 'air_bersih' | 'keuangan_mikro' | 'pengolahan_sampah' | 'lainnya' | string;
  description?: string;
  manager_name?: string;
  phone?: string;
  email?: string;
  is_active: number | boolean;
  created_at?: string;
  totalMarketUnits?: number;
  totalFoodPrograms?: number;
  totalCashAccounts?: number;
  totalJournals?: number;
  totalBudgets?: number;
  totalAssets?: number;
  totalDocuments?: number;
}

export interface MarketZone {
  id: string;
  business_unit_id: string;
  zone_code: string;
  name: string;
  description?: string;
  color_code: string;
  unitCount?: number;
  occupiedCount?: number;
  overdueCount?: number;
  availableCount?: number;
}

export interface MarketUnitHistory {
  id: string;
  market_unit_id: string;
  change_type: 'kepemilikan' | 'sewa' | 'peralihan' | 'pemeliharaan';
  party_name: string;
  id_number?: string;
  phone?: string;
  proof_document?: string;
  start_date: string;
  end_date?: string;
  price?: number;
  notes?: string;
  created_at: string;
}

export interface MarketUnit {
  id: string;
  zone_id: string;
  business_unit_id: string;
  unit_code: string;
  unit_type: 'kios' | 'los' | 'lapak';
  area_m2: number;
  daily_rate: number;
  monthly_rate: number;
  annual_rate: number;
  purchase_price?: number;
  owner_name?: string;
  ownership_status?: string;
  ownership_proof?: string;
  rental_proof?: string;
  status: 'tersedia' | 'terisi' | 'menunggak' | 'pemeliharaan';
  coord_x: number;
  coord_y: number;
  width: number;
  height: number;
  zoneCode?: string;
  zoneName?: string;
  zoneColor?: string;
  occupancyId?: string;
  occupancyAgreementNumber?: string;
  merchantId?: string;
  merchantCode?: string;
  merchantName?: string;
  merchantPhone?: string;
  rateAgreed?: number;
  totalDue?: number;
  histories?: MarketUnitHistory[];
}

export interface Merchant {
  id: string;
  merchant_code: string;
  full_name: string;
  nik?: string;
  phone?: string;
  address?: string;
  business_type?: string;
  status: 'aktif' | 'nonaktif';
  activeUnitsCount?: number;
  totalArrears?: number;
}

export interface MarketCharge {
  id: string;
  occupancy_id: string;
  merchant_id: string;
  market_unit_id: string;
  charge_type_id: string;
  chargeTypeName?: string;
  description: string;
  amount_due: number;
  amount_paid: number;
  due_date: string;
  period_label?: string;
  status: 'unpaid' | 'partial' | 'paid' | 'overdue';
  merchantName?: string;
  merchantCode?: string;
  unitCode?: string;
  zoneName?: string;
}

export interface Payment {
  id: string;
  business_unit_id: string;
  merchant_id: string;
  payment_date: string;
  amount: number;
  method: 'tunai' | 'transfer' | 'qris';
  reference_number: string;
  notes?: string;
  merchantName?: string;
}

export interface FoodProgram {
  id: string;
  code: string;
  name: string;
  program_type: 'peternakan' | 'pertanian' | 'perikanan' | 'kemitraan';
  description?: string;
  budget_allocated: number;
  start_date: string;
  end_date?: string;
  status: 'perencanaan' | 'aktif' | 'panen' | 'selesai';
  partnerCount?: number;
  capitalUsed?: number;
}

export interface LivestockBatch {
  id: string;
  program_id: string;
  programName?: string;
  batch_code: string;
  livestock_type: string;
  initial_count: number;
  current_count: number;
  birth_count: number;
  death_count: number;
  sold_count: number;
  average_weight_kg: number;
  purchase_cost: number;
  notes?: string;
  status: string;
}

export interface LivestockEvent {
  id: string;
  batch_id: string;
  batchCode?: string;
  event_date: string;
  event_type: 'pakan' | 'kematian' | 'kelahiran' | 'kesehatan_vaksin' | 'penimbangan' | 'penjualan';
  count_change: number;
  weight_kg: number;
  cost_amount: number;
  description: string;
  createdByName?: string;
}

export interface CropCycle {
  id: string;
  program_id: string;
  programName?: string;
  cycle_code: string;
  crop_name: string;
  land_area_ha: number;
  planting_date: string;
  harvest_estimated_date?: string;
  harvest_actual_date?: string;
  expected_yield_kg: number;
  actual_yield_kg: number;
  cost_total: number;
  status: string;
}

export interface FishBatch {
  id: string;
  program_id: string;
  programName?: string;
  pond_identifier: string;
  species: string;
  fingerlings_stocked: number;
  current_estimate: number;
  feed_consumed_kg: number;
  stocking_date: string;
  harvest_estimated_date?: string;
  status: string;
}

export interface ChartOfAccount {
  id: string;
  account_code: string;
  account_name: string;
  account_type: 'aset' | 'kewajiban' | 'ekuitas' | 'pendapatan' | 'beban';
  normal_balance: 'debit' | 'credit';
  business_unit_id?: string | null;
  businessUnitName?: string | null;
  is_active?: number | boolean;
  totalDebit?: number;
  totalCredit?: number;
  currentBalance?: number;
}

export interface JournalLine {
  id: string;
  journal_entry_id?: string;
  account_id: string;
  accountCode?: string;
  accountName?: string;
  description?: string;
  debit: number;
  credit: number;
  business_unit_id?: string;
}

export interface JournalEntry {
  id: string;
  journal_number: string;
  journal_date: string;
  description: string;
  status: 'draft' | 'submitted' | 'approved' | 'posted' | 'reversed';
  source_type: string;
  business_unit_id: string;
  businessUnitName?: string;
  createdByName?: string;
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  attachmentCount?: number;
  lines: JournalLine[];
}

export interface JournalTemplateLine {
  account_id: string;
  accountCode?: string;
  accountName?: string;
  description?: string;
  debit?: number;
  credit?: number;
  business_unit_id?: string;
}

export interface JournalTemplate {
  id: string;
  organization_id: string;
  business_unit_id?: string;
  businessUnitName?: string;
  businessUnitCode?: string;
  name: string;
  description?: string;
  lines: JournalTemplateLine[];
  created_at?: string;
}

export interface CalkNote {
  id: string;
  report_id: string;
  note_code: string;
  category: 'gambaran_umum' | 'kebijakan_akuntansi' | 'penjelasan_akun' | 'pengungkapan_lain';
  title: string;
  narrative: string;
  order_index: number;
  values?: {
    id: string;
    label: string;
    current_period_val: number;
    prev_period_val: number;
    notes?: string;
  }[];
}

export interface AuditLog {
  id: string;
  actor_user_id?: string;
  actorName?: string;
  actorUsername?: string;
  actorRole?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details: string;
  occurred_at: string;
}

export type DocumentCategory = 
  | 'perjanjian_sewa' 
  | 'aturan_pedagang' 
  | 'perjanjian_jual_beli' 
  | 'kemitraan' 
  | 'surat_peringatan' 
  | 'bast'
  | 'sk_direktur'
  | 'surat_tugas';

export interface LetterTemplate {
  id: string;
  template_code: string;
  category: DocumentCategory;
  title: string;
  description?: string;
  body_template: string;
  terms_template?: string;
}

export interface LegalDocument {
  id: string;
  organization_id: string;
  business_unit_id?: string | null;
  businessUnitName?: string;
  document_number: string;
  document_type: DocumentCategory;
  title: string;
  first_party_name: string;
  first_party_role: string;
  second_party_name: string;
  second_party_id_number?: string;
  second_party_phone?: string;
  second_party_address?: string;
  related_unit_code?: string;
  effective_date: string;
  expiry_date?: string;
  financial_value: number;
  content: string;
  terms?: string;
  status: 'draft' | 'diterbitkan' | 'ditandatangani' | 'kadaluarsa';
  signed_first_party: number;
  signed_second_party: number;
  created_by?: string;
  createdByName?: string;
  created_at: string;
  updated_at: string;
  orgName?: string;
  orgLegalNumber?: string;
  orgVillage?: string;
  orgDistrict?: string;
  orgRegency?: string;
  orgProvince?: string;
  orgAddress?: string;
  orgPhone?: string;
  orgEmail?: string;
  orgLogoBumdes?: string;
  orgLogoDesa?: string;
}

export interface FixedAsset {
  id: string;
  organization_id?: string;
  business_unit_id: string;
  businessUnitCode?: string;
  businessUnitName?: string;
  asset_code: string;
  name: string;
  category: 'tanah' | 'gedung_pasar' | 'kandang' | 'kolam' | 'mesin_alat' | 'kendaraan' | 'peralatan_kantor' | 'lainnya' | string;
  acquisition_date: string;
  acquisition_cost: number;
  useful_life_months: number;
  salvage_value?: number;
  accumulated_depreciation: number;
  current_value: number;
  depreciation_method?: 'garis_lurus' | 'tanpa_penyusutan' | string;
  acquisition_source?: string;
  asset_account_id?: string | null;
  assetAccountCode?: string | null;
  assetAccountName?: string | null;
  accumulated_account_id?: string | null;
  accumulatedAccountCode?: string | null;
  accumulatedAccountName?: string | null;
  expense_account_id?: string | null;
  expenseAccountCode?: string | null;
  expenseAccountName?: string | null;
  funding_account_id?: string | null;
  fundingAccountCode?: string | null;
  fundingAccountName?: string | null;
  acquisition_journal_id?: string | null;
  acquisitionJournalNumber?: string | null;
  acquisitionJournalStatus?: string | null;
  last_depreciated_period?: string | null;
  depreciatedPeriodsCount?: number;
  monthlyDepreciation?: number;
  depreciableRemaining?: number;
  isFullyDepreciated?: boolean;
  location?: string | null;
  condition?: 'baik' | 'rusak_ringan' | 'rusak_berat' | string;
  status?: 'aktif' | 'dihapuskan' | 'terjual' | string;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AssetDepreciation {
  id: string;
  asset_id: string;
  period_ym: string;
  depreciation_date: string;
  amount: number;
  accumulated_after: number;
  book_value_after: number;
  journal_entry_id?: string | null;
  journalNumber?: string | null;
  journalStatus?: string | null;
  reversal_journal_id?: string | null;
  reversalJournalNumber?: string | null;
  status: 'posted' | 'reversed' | string;
  notes?: string | null;
  created_at?: string;
}
