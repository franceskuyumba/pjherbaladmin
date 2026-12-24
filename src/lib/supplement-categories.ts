export type SupplementSubcategory = { id: string; name: string; products: string[] };
export type SupplementCategory = { id: string; code: string; name: string; english: string; subcategories: SupplementSubcategory[] };

export const SUPPLEMENT_CATEGORIES: SupplementCategory[] = [
  { id:'bone-joints-body', code:'A', name:'Mifupa, Viungo na Mwili', english:'Bones, Joints & Body', subcategories:[
    {id:'bone-health',name:'Afya ya Mifupa (Bone Health)',products:['HIGH CALCIUM','NATURAL LIQUID','BROKEN GANODERMA','FOLIC ACID']},
    {id:'joint-health',name:'Afya ya Viungo na Maungio (Joint Health)',products:['PROPOLIS','HIGH CALCIUM','MIDDLE AGED']},
    {id:'healthy-aging',name:'Kuzeeka kwa Afya na Umri wa Kati (Healthy Aging)',products:['MIDDLE AGED','NATURAL VITAMINS','FISH OIL','BROKEN GANODERMA']},
  ]},
  { id:'heart-blood', code:'B', name:'Moyo na Damu', english:'Heart & Blood', subcategories:[
    {id:'heart-health',name:'Afya ya Moyo (Heart Health)',products:['FISH OIL','LECITHIN','SPIRULINA','GINKGO TEA']},
    {id:'blood-pressure',name:'Udhibiti wa Presha (Blood Pressure Support)',products:['GINKGO TEA','HIGH CALCIUM','LECITHIN','SPIRULINA','PROPOLIS','REISH COFFEE','COENZYME Q10']},
    {id:'circulation',name:'Mzunguko wa Damu (Blood Circulation)',products:['GINKGO TEA','LECITHIN','SPIRULINA','HIGH CALCIUM','REISH COFFEE','COENZYME Q10']},
    {id:'cholesterol',name:'Kolesto na Mafuta Mwilini (Cholesterol & Lipid Support)',products:['LECITHIN','FISH OIL','ALOE CAPSULE','CHRYTHANTHEMUM TEA','ANTILIPAEMIC TEA']},
    {id:'blood-nutrition',name:'Damu na Lishe (Blood & Nutrition)',products:['FOLIC ACID','GYROPHORA','SPIRULINA','BROKEN GANODERMA','HIGH CALCIUM','COENZYME Q10']},
    {id:'blood-sugar',name:'Sukari ya Damu (Blood Sugar Support)',products:['GINKGO TEA','LECITHIN','PROPOLIS','SPIRULINA','BROKEN GANODERMA']},
  ]},
  { id:'brain-mind', code:'C', name:'Ubongo na Akili', english:'Brain & Mind', subcategories:[
    {id:'memory-brain',name:'Kumbukumbu na Ubongo (Memory & Brain Health)',products:['GINKGO TEA','FISH OIL','FOLIC ACID','NATURAL VITAMINS']},
    {id:'sleep-stress',name:'Usingizi na Utulivu wa Akili (Sleep & Stress Support)',products:['MELATONIN','PEANUT SLEEP AID','NATURAL CALCIUM','MIDDLE AGED','NATURAL VITAMIN E']},
    {id:'headache-dizziness',name:'Maumivu ya Kichwa na Kizunguzungu (Headache & Dizziness Support)',products:['GINKGO TEA','LECITHIN','FOLIC ACID','NATURAL CALCIUM']},
  ]},
  { id:'digestive-liver-kidney', code:'D', name:'Tumbo, Ini na Figo', english:'Digestive System, Liver & Kidneys', subcategories:[
    {id:'digestive',name:'Mmeng’enyo wa Chakula na Choo (Digestive Health)',products:['ISOMALTO','SPIRULINA','ALOE CAPSULE','FISH PEPTIDE']},
    {id:'stomach-comfort',name:'Vidonda vya Tumbo, Gesi na Acid (Stomach Comfort)',products:['ISOMALTO','PROPOLIS','ALOE CAPSULE','ANTIPELMEC TEA']},
    {id:'liver',name:'Afya ya Ini (Liver Health)',products:['LECITHIN','GYROPHORA','BROKEN GANODERMA','ALOE CAPSULE','ISOMALTO','ANTILIPAEMIC TEA','CHRYTHANTHEMUM TEA']},
    {id:'kidney-urinary',name:'Afya ya Figo na Njia ya Mkojo (Kidney & Urinary Health)',products:['GYROPHORA','BROKEN GANODERMA','SPIRULINA','LECITHIN','ALOE CAPSULE']},
  ]},
  { id:'immunity-energy-respiratory', code:'E', name:'Kinga, Nguvu na Upumuaji', english:'Immunity, Energy & Respiratory', subcategories:[
    {id:'immune',name:'Kinga ya Mwili (Immune Support)',products:['PROPOLIS','SPIRULINA','HIGH CALCIUM','BROKEN GANODERMA']},
    {id:'energy',name:'Nguvu na Stamina (Energy & Vitality)',products:['ENERGY CUP','MIDDLE AGED','NATURAL VITAMINS','SPIRULINA','SOY FISH PEPTIDE','VITALITY COFFEE']},
    {id:'allergy',name:'Mzio (Allergy Support)',products:['SPIRULINA','HIGH CALCIUM','BROKEN GANODERMA','MIDDLE AGED']},
    {id:'respiratory',name:'Pumzi na Kifua (Respiratory Health)',products:['GINKGO TEA','FISH OIL','SPIRULINA','BROKEN GANODERMA','CORDYCEPS']},
  ]},
  { id:'beauty-eyes-weight', code:'F', name:'Urembo, Macho na Uzito', english:'Beauty, Eyes & Weight', subcategories:[
    {id:'eye-health',name:'Afya ya Macho (Eye Health)',products:['SPIRULINA','FISH OIL','NATURAL VITAMINS','FOLIC ACID','MIDDLE AGED']},
    {id:'skin-care',name:'Ngozi na Urembo (Skin Care)',products:['ALOE SOAP','ALOE CAPSULE','SPIRULINA','PROPOLIS','GYROPHORA']},
    {id:'weight-management',name:'Kupunguza Uzito na Kitambi (Weight Management)',products:['ANTIPELMEC TEA','ALOE CAPSULE','FISH OIL','LECITHIN','CHRYTHANTHEMUM TEA']},
  ]},
  { id:'reproductive-health', code:'G', name:'Uzazi na Afya ya Jinsia', english:'Reproductive & Sexual Health', subcategories:[
    {id:'womens-health',name:'Afya ya Mwanamke na Uzazi (Women’s Health & Fertility)',products:['GYROPHORA','SOY BEAN','SOY ISOFLAVONES','NATURAL VITAMIN E','FOLIC ACID','PANTLINER','ALOE CAPSULE','SOY AND FISH PEPTIDE']},
    {id:'mens-health',name:'Afya ya Uzazi kwa Mwanaume (Men’s Reproductive Health)',products:['CHITOSAN','GYROPHORA','NATURAL VITAMIN E','FOLIC ACID','VITALITY COFFEE','REISH COFFEE']},
    {id:'prostate',name:'Afya ya Tezi Dume (Prostate Health)',products:['SPIRULINA','FISH OIL','PROPOLIS','BROKEN GANODERMA','MIDDLE AGED','CHITOSAN','GYROPHORA']},
    {id:'ent',name:'Afya ya Sikio, Pua na Kinywa (ENT Health)',products:['NATURAL LIQUID','ALOE TOOTHPASTE','CORDYCEPS','ALOE CAPSULE','BROKEN GANODERMA','HIGH CALCIUM']},
  ]},
];

const ALIASES: Record<string,string[]> = {
  'ALOE MAGIC TOOTHPASTE':['ALOE TOOTHPASTE'],
  'TRIPLE NURSING CARE FLOURIDE-FREE TOOTHPASTE':['ALOE TOOTHPASTE'],
  'ANTILIPAEMIC HERBAL TEA':['ANTILIPAEMIC TEA'],
  'BROKEN GANODERMA':['BROKEN GANODERMA'],
  'COENZYME Q10 SOFT CAPSULES':['COENZYME Q10'],
  'HIGH CALCIUM & PROTEIN POWDER':['HIGH CALCIUM'],
  'NATURAL LIQUID AND CALCIUM':['NATURAL LIQUID','NATURAL CALCIUM'],
  'NATURAL LIQUID CALCIUMCAPSULE':['NATURAL LIQUID','NATURAL CALCIUM'],
  'CHRYTHANTHEMUM  TEA':['CHRYTHANTHEMUM TEA'],
  'CHITOSAN':['CHITOSAN'],
  'FOLIC ACID SOFT CAPSULE':['FOLIC ACID'],
  'FOLIC ACIDS':['FOLIC ACID'],
  'FOLIC ACIDSAND IRON SUPLEMENT':['FOLIC ACID'],
  'LECITHIN  CAPSULES':['LECITHIN'],
  'PROPOLIS SOFT CAPSULE':['PROPOLIS'],
  'SOY BEAN':['SOY BEAN'],
  'SOY AND FISH PEPTIDE':['SOY BEAN','FISH PEPTIDE'],
  'SOY FISH PEPTIDE':['SOY BEAN','FISH PEPTIDE'],
  'SOY FISH PEPTIDE':['SOY BEAN','FISH PEPTIDE'],
  'SPIRULINA TABLETS':['SPIRULINA'],
  'VITALITY COFEE':['VITALITY COFFEE'],
};

export function getSupplementTerms(productName: string): string[] {
  const name = productName.toUpperCase().replace(/\s+/g,' ').trim();
  const exact = ALIASES[name];
  if (exact) return exact;
  return Object.entries(ALIASES).find(([key]) => name.includes(key))?.[1] || [];
}

export function getSupplementPlacements(productName: string) {
  const terms = getSupplementTerms(productName);
  return SUPPLEMENT_CATEGORIES.flatMap(category => category.subcategories
    .filter(sub => sub.products.some(term => terms.includes(term)))
    .map(sub => ({ categoryId: category.id, categoryName: category.name, subcategoryId: sub.id, subcategoryName: sub.name })));
}
