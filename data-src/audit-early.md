# PAL 早期英文文献核对（2026-12-03）

范围：1985–2021 年非 SPIE 英文 DOI 文献，共 16 条。以下“匹配”仅指标题、作者顺序、年份与期刊，不代表全文参数均已复核。原库未存卷、期、页码，属于全库书目字段缺失，不能称为完整参考文献核验通过。Crossref API 当前无法访问，采用出版社及 PubMed 记录；未获取到的原文不作已核实处理。

| ID | 书目结果 | 卷(期):页码/文章号 | 核查来源 |
|---|---|---|---|
| greguss1985-the-tube-peeper | 部分确认，未取得出版方直接记录；DOI 尚待直接验证 | 17(1):41–45 | https://optics.fudan.edu.cn/2b/d8/c39767a469976/page.htm |
| ian1994-panoramic-lens | 匹配 | 33(31):7356–7361 | https://www.wip.osapublishing.org/ao/abstract.cfm?uri=ao-33-31-7356 |
| ma2011-design-of-a | 匹配 | 19(5):3843–3853 | https://opg.optica.org/oe/issue.cfm?issue=5&volume=19 |
| huang2012-design-of-panoramic | 匹配 | 20(6):6085–6096 | https://pubmed.ncbi.nlm.nih.gov/22418488/ |
| huang2013-stray-light-analysis | 匹配 | 21(9):10810–10820 | https://pubmed.ncbi.nlm.nih.gov/23669938/ |
| wang2015-design-of-panoramic | 匹配 | 23(15):19489–19499 | https://pubmed.ncbi.nlm.nih.gov/26367607/ |
| cheng2016-design-of-an | 匹配 | 24(3):2664–2677 | https://pubmed.ncbi.nlm.nih.gov/26906838/ |
| liu2016-design-of-high | 匹配 | 680:012011 | https://doi.org/10.1088/1742-6596/680/1/012011 |
| luo2016-non-blind-area | PubMed 与原库匹配；聚合库作者冲突，不据此改作者 | 24(5):4913–4923 | https://pubmed.ncbi.nlm.nih.gov/29092319/ |
| zhou2016-comparison-of-two | 匹配 | 55(12):3219–3225 | https://opg.optica.org/ao/abstract.cfm?uri=ao-55-12-3219 |
| huang2017-design-of-a | 匹配，连字符大小写不构成错误 | 25(22):27691–27705 | https://pubmed.ncbi.nlm.nih.gov/29092240/ |
| wang2019-extremely-wide-angle | 匹配 | 58(16):4381–4389 | https://doi.org/10.1364/AO.58.004381 |
| zhang2020-design-of-a | 匹配 | 59(19):5737–5744 | https://opg.optica.org/ao/abstract.cfm?uri=ao-59-19-5737 |
| zhou2020-design-and-implementation | 匹配 | 59(36):11246–11252 | https://pubmed.ncbi.nlm.nih.gov/33362046/ |
| gao2021-design-of-a | 匹配 | 60(11):3094–3102 | https://www.wip.osapublishing.org/ao/abstract.cfm?uri=ao-60-11-3094 |
| wang2021-design-of-a | 书目匹配；参数发现冲突 | 60(22):6448–6455 | https://opg.optica.org/ao/abstract.cfm?uri=ao-60-22-6448 |

## 技术参数与来源问题

- `wang2021-design-of-a`：原库 fno=2.2；出版方 Table 1 的广角端为 4.22、长焦端为 6.51，应按工况记录。原库 ttl=40 也不能由当前证据支持，须重新定位原文总长定义。摘要的广角视场 25°–100° 与 Table 1 的 30°–100° 存在原文内部差异，不能静默任选其一。
- `zhou2016-comparison-of-two`：Table 1 焦距为 −0.86 mm，原库为 +0.86 mm；若站点使用焦距绝对值，须明确这一数据约定，不能混同有符号焦距。
- `greguss1985-the-tube-peeper`：原条目引用 PDF p.5、Fig.14 作为 6 mm 直径来源；当前没有对应原文可逐页验证，仍待证据复核。
- 部分摘要参数与库中一致：2015 ogive 文献 10.375 mm、45°–85°；2020 Zhang 文献 22°–120°；2021 Gao 文献 F/2.5。其余未出现在可访问记录中的参数仍待全文核验。
- `luo2016-non-blind-area` 的 OpenAlex 作者第二位与 PubMed 不同，PubMed 为 Jian Bai。保留原库作者，记录冲突，等待出版社原文最终确认。

全部条目的技术参数、摘要解读、局限判断均不能仅凭书目命中标为已验证。
