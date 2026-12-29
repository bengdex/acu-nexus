// 教材目錄靜態表：由 scripts/build_toc_static.py 自 data/textbook-toc.v1.json 生成，請勿手改。
// 來源：梁繁榮、王華主編《針灸學》新世紀第五版（中國中醫藥出版社 2021）目錄紙本 13–23 頁。
// 頁碼為紙本頁；正文 PDF 頁碼＝紙本頁碼＋25。本表只作查頁與跳轉索引。

export interface TocChapter { part: string; title: string; page: string }
export interface TocItem { name: string; page: string; mer?: string }
export interface TocGroup { title: string; items: TocItem[] }
export interface TocDisease { name: string; page: string; extra: string; /** 站內已有教材方，可跳 */ jump: boolean }
export interface TocSection { name: string; page: string; diseases: TocDisease[] }

export const TOC_CHAPTERS: TocChapter[] = [
  { part: "绪论", title: "针灸学发展简史、对外传播、基本内容及学习方法", page: "1" },
  { part: "上篇 经络腧穴", title: "第一章 经络总论", page: "9" },
  { part: "上篇 经络腧穴", title: "第二章 腧穴总论", page: "21" },
  { part: "上篇 经络腧穴", title: "第三章 经络腧穴各论", page: "30" },
  { part: "中篇 刺灸方法", title: "第四章 刺灸法总论", page: "125" },
  { part: "中篇 刺灸方法", title: "第五章 刺灸法各论", page: "132" },
  { part: "下篇 针灸治疗", title: "第六章 针灸治疗总论", page: "189" },
  { part: "下篇 针灸治疗", title: "第七章 针灸治疗各论", page: "206" },
  { part: "附篇 参考资料", title: "第八章 针灸研究进展", page: "305" },
  { part: "附篇 参考资料", title: "第九章 古代人体部位释义", page: "311" },
  { part: "附篇 参考资料", title: "第十章 子午流注针法与灵龟八法", page: "315" },
  { part: "附篇 参考资料", title: "第十一章 针灸歌赋选", page: "330" },
];

export const TOC_GROUPS: TocGroup[] = [
  { title: "经络腧穴各论（第三章）", items: [{ name: "手太阴肺经", page: "30", mer: "LU" }, { name: "手阳明大肠经", page: "33", mer: "LI" }, { name: "足阳明胃经", page: "38", mer: "ST" }, { name: "足太阴脾经", page: "47", mer: "SP" }, { name: "手少阴心经", page: "52", mer: "HT" }, { name: "手太阳小肠经", page: "54", mer: "SI" }, { name: "足太阳膀胱经", page: "59", mer: "BL" }, { name: "足少阴肾经", page: "71", mer: "KI" }, { name: "手厥阴心包经", page: "77", mer: "PC" }, { name: "手少阳三焦经", page: "80", mer: "TE" }, { name: "足少阳胆经", page: "85", mer: "GB" }, { name: "足厥阴肝经", page: "94", mer: "LR" }, { name: "奇经八脉及相关腧穴", page: "98" }, { name: "十五络脉及其络穴", page: "113" }, { name: "常用经外奇穴", page: "114" }] },
  { title: "刺灸法各论（第五章）", items: [{ name: "毫针刺法", page: "132" }, { name: "灸法", page: "145" }, { name: "拔罐法（附刮痧法 153）", page: "150" }, { name: "特殊针具刺法", page: "154" }, { name: "穴位特种疗法", page: "163" }, { name: "电针法", page: "168" }, { name: "头针法", page: "170" }, { name: "耳针法", page: "174" }] },
  { title: "针灸治疗总论（第六章）", items: [{ name: "针灸治疗作用", page: "189" }, { name: "治疗原则", page: "190" }, { name: "临床诊治特点", page: "193" }, { name: "治病特点", page: "194" }, { name: "针灸处方", page: "195" }, { name: "特定穴临床应用", page: "197" }] },
];

export const TOC_SECTIONS: TocSection[] = [
  { name: "内科病证", page: "206", diseases: [{ name: "中风", page: "206", extra: "附假性延髓麻痹 207", jump: true }, { name: "眩晕", page: "208", extra: "附高血压 209", jump: true }, { name: "头痛", page: "210", extra: "附偏头痛 211", jump: true }, { name: "面瘫", page: "212", extra: "", jump: true }, { name: "痹证", page: "213", extra: "", jump: true }, { name: "痿证", page: "214", extra: "附小儿麻痹后遗症 215、重症肌无力 216、脊髓空洞症 216", jump: true }, { name: "面痛", page: "217", extra: "", jump: true }, { name: "感冒", page: "218", extra: "", jump: true }, { name: "咳嗽", page: "218", extra: "", jump: true }, { name: "哮喘", page: "220", extra: "", jump: true }, { name: "心悸", page: "221", extra: "", jump: true }, { name: "不寐", page: "222", extra: "", jump: true }, { name: "郁证", page: "223", extra: "", jump: true }, { name: "癫狂", page: "224", extra: "", jump: true }, { name: "痫病", page: "225", extra: "", jump: true }, { name: "痴呆", page: "227", extra: "", jump: true }, { name: "颤证", page: "228", extra: "", jump: true }, { name: "消渴", page: "229", extra: "", jump: true }, { name: "胁痛", page: "230", extra: "", jump: true }, { name: "胃痛", page: "231", extra: "", jump: true }, { name: "腹痛", page: "232", extra: "", jump: true }, { name: "呕吐", page: "233", extra: "", jump: true }, { name: "呃逆", page: "234", extra: "", jump: true }, { name: "泄泻", page: "235", extra: "", jump: true }, { name: "痢疾", page: "236", extra: "", jump: true }, { name: "便秘", page: "237", extra: "", jump: true }, { name: "癃闭", page: "238", extra: "附慢性前列腺炎 239、良性前列腺增生 240", jump: true }, { name: "阳痿", page: "240", extra: "附性功能障碍 241", jump: true }, { name: "遗精", page: "242", extra: "", jump: true }, { name: "疟疾", page: "243", extra: "", jump: true }] },
  { name: "妇儿科病证", page: "244", diseases: [] },
  { name: "皮外伤科病证", page: "260", diseases: [] },
  { name: "五官科病证", page: "281", diseases: [] },
  { name: "急症", page: "290", diseases: [] },
  { name: "其他病证", page: "295", diseases: [] },
];
