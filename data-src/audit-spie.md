# SPIE 文献书目核查

核查日期：2026-12-03。范围：源库所有 20 条 `10.1117` DOI 条目。未修改源库。

限制：Crossref API 经 Web 工具无法读取，shell 网络遭 WinError 10013 禁止；SPIE 文章页抽查返回 Incapsula 拦截或不可访问。以下严格区分原文/机构记录核对与二级索引线索。二级索引一致不等于完成出版社交叉验证；未确认 DOI 不判为无效。源库普遍无 volume/issue/pages/articleNumber 字段，以下补充值供后续录入，不把缺省值视为已有值错误。技术指标、分类和引用关系未纳入此书目审核。

## 已发现须修正问题

- `matthys1991-endoscopic-measurement-using` 作者漏列 John A. Gilbert、Pal Greguss。应依序为 Donald R. Matthys, John A. Gilbert, Pal Greguss；卷期页为 30(10), 1455–1460 (1991)。[共同作者个人履历](https://concretecanoe.org/Webmaster/Resume/resume.htm) 与 [EBSCO 索引](https://openurl.ebsco.com/results?bquery=IS+00913286+AND+DT+1991+AND+VI+30+AND+IP+10&sid=ebsco%3Aocu_results%3Asitemap) 一致。状态：Needs fix。

## 逐条结果

| ID / DOI | 核查结果与差异 | 证据及等级 |
|---|---|---|
| matthys1991-endoscopic-measurement-using / 10.1117/12.55965 | 标题、年份、刊名一致；作者由 1 人补为 3 人，顺序见上。 | [作者履历](https://concretecanoe.org/Webmaster/Resume/resume.htm)，作者来源，Needs fix |
| niu2007-improvement-in-design / 10.1117/12.755572 | 标题、四位作者、2007 年获二级文献索引支持；线索卷 6834、文章号 683428。DOI 未独立解析；venue 为泛称 Conference / Proceedings，应补实际会议录名。 | [索引关联记录](https://eurekamag.com/research/052/505/052505411.php)，Check suggested |
| yao2012-design-of-a / 10.1117/12.974921 | 2012 年及首作者 Yao 与高校记录一致；高校列表仅写 Yao、Bai，无法据此断定源库四人作者列表错误。勿用 2016 中文同名文献替代本条。DOI 和完整作者待原文确认。 | [华中科技大学材料](https://wnlo.hust.edu.cn/__local/4/5C/6B/B14E54686898B1900601BDB64AE_661540B7_697CA.pdf?e=.pdf)，Check suggested |
| wang2014-design-of-vari / 10.1117/12.2071224 | 标题、作者 Luo/Bai/Yao、2014 一致；9272:927216。ID 的 wang 是历史标识，实际 authors 已正确为 Luo，不能单凭 ID 判作者错误；venue 泛称待补。 | [作者平台记录](https://www.researchgate.net/publication/289305840_Design_of_vari-focal_panoramic_annular_lenses_based_on_Alvarez_surfaces)，Check suggested |
| wang2014-distortion-control-for / 10.1117/12.2071692 | 标题、作者 Zhou/Bai、2014 一致；9272:92721D；venue 泛称待补。 | [索引](https://eurekamag.com/research/098/102/098102110.php)、[作者平台](https://www.researchgate.net/publication/288772019_Distortion_control_for_panoramic_annular_lens_with_Q-type_aspheres)，Check suggested |
| wang2015-design-of-a / 10.1117/12.2194061 | 标题、作者 Gong/Cheng/Xu/Wang、2015 一致。会议录为 2015 International Conference on Optical Instruments and Technology: Optical Systems and Modern Optoelectronic Instruments；9618:961816。 | [Crossref 衍生索引](https://ouci.dntb.gov.ua/en/works/loLZ55E9/)、[作者平台](https://www.researchgate.net/publication/283797223_Design_of_a_novel_panoramic_lens_without_central_blindness)，Check suggested |
| macewen2016-a-novel-design / 10.1117/12.2232205 | 作者 Luo/Bai、2016、标题一致；卷 9904。ID 的 macewen 不等于实际首作者，venue 泛称待补。 | [作者平台](https://www.researchgate.net/publication/305727562_A_novel_design_of_dual-channel_optical_system_of_star-tracker_based_on_non-blind_area_PAL_system)，Check suggested |
| wang2016-a-design-of / 10.1117/12.2245864 | SPIE 官方 2016 会议程序确认作者 Bian/Ma/Zhang、标题（程序用 rectangle，源库用 rectangular）及 Optical Design and Testing VII；最终 DOI 未独立解析。卷 10021、100211A 获索引支持。 | [SPIE 官方程序](https://spie.org/Documents/ConferencesExhibitions/PA16-Final-L.pdf)、[SPIE 摘要集](https://spie.org/documents/ConferencesExhibitions/Programs/Archived%20Programs2/PA16-Abstracts-lr.pdf)，Check suggested |
| wang2016-optical-design-of / 10.1117/12.2246996 | SPIE 官方摘要集确认标题、作者 Xu/Cheng/Wang 及会议；最终 DOI 待独立解析；索引给出 10021:100211V。venue 泛称待补。 | [SPIE 官方摘要集](https://spie.org/documents/ConferencesExhibitions/Programs/Archived%20Programs2/PA16-Abstracts-lr.pdf)，Check suggested |
| yao2016-design-of-a / 10.1117/1.oe.55.12.125103 | 标题、九位作者顺序、2016、Optical Engineering 一致；55(12):125103。出版社正文仍待访问。 | [EBSCO 索引](https://openurl.ebsco.com/c/t4a2lo/results?bquery=IS+0091-3286+AND+VI+55+AND+IP+12+AND+DT+2016&crl=f&page=1&searchDescription=Optical+Engineering%2C+2016%2C+Vol+55%2C+Issue+12&sid=ebsco%3Aocu%3Arecord)、[索引](https://eurekamag.com/research/107/454/107454683.php)，Check suggested |
| pernechele2018-introduction-to-panoramic / 10.1117/3.2322575 | 机构技术报告确认标题、作者、2018、SPIE Press、SL38 和 DOI；图书馆目录亦一致。 | [INAF 机构报告](https://openaccess.inaf.it/bitstream/20.500.12386/32518/5/OAPD-HYP-TR001-Hyperemispheric%20Lens%20Geometric%20Calibration%20-20220718.pdf)、[图书馆目录](https://katalog.slub-dresden.de/en/id/0-1025153189)，书目匹配；DOI 直解待补 |
| liu2019-design-of-cemented / 10.1117/12.2548110 | 书目记录及会议录目录确认标题、作者 Liu/Wang、2019；11338:113383N。SPIE 本页被 Incapsula 拦截，DOI 未解析。 | [会议录目录](https://www.proceedings.com/content/052/052024webtoc.pdf)、[图书馆记录](https://catalogo.rebiun.org/OpacDiscovery/public/catalog/detail/pdf?detailId=b2FpOmNlbGVicmF0aW9uOmVzLmJhcmF0ei5yZW4vMzI5Njc2NDI)，Check suggested |
| wang2019-design-of-high / 10.1117/12.2547629 | 标题、2019、会议录一致；作者 5 人获平台记录支持，第五人 Hua Yongxiao / Yongxiao Hua 存姓名排列差异需按原文确认；11338:113382I。 | [已发表论文参考文献](https://www.tandfonline.com/doi/full/10.1080/17538947.2025.2545584)、[作者平台](https://www.researchgate.net/publication/338021945_Design_of_high_resolution_panoramic_annular_lens_system)，Check suggested |
| wenwei2019-design-of-compact / 10.1117/12.2504902 | 标题、2019 及 Ye Wenwei/Zeng Zhenhuang/Lin Feng 获二级线索支持；10841:1084114。完整 DOI+作者仍待原文确认。 | [作者平台关联记录](https://www.researchgate.net/publication/298183691_Optical_design_of_fish-eye_lens_used_for_monitoring_system)、[索引](https://eurekamag.com/research/099/120/099120327.php)，Check suggested |
| johnson2022-multi-spectral-panoramic / 10.1117/12.2618003 | 已发表论文参考文献确认 Johnson J.B./Brown J.、2022、会议录及 1210302；Brown 全名 Joshua 未从原文独立确认，DOI 待解析。 | [已发表论文](https://www.mdpi.com/2304-6732/12/5/453)，Check suggested |
| yang2022-design-of-a / 10.1117/12.2642220 | 官方会议程序及 JST 索引确认标题、作者四人顺序、2022、12315:1231519。DOI 待独立解析。 | [官方会议程序](https://meeting.cncos.org.cn/pa2022/doc/SPIE-COS-Photonics-Asia-2022-Digital-Forum.pdf)、[JST](https://jglobal.jst.go.jp/detail?JGLOBAL_ID=202302261680064658)，Check suggested |
| liao2023-comprehensive-stray-light / 10.1117/12.2688424 | SPIE 官方程序确认标题、作者 Liao/Bai、2023；目录确认 12765:127651U；DOI 待独立解析。 | [SPIE 官方程序](https://spie.org/documents/ConferencesExhibitions/Programs/2023/SPIE-Photonics-Asia-2023-Technical-Program.pdf)、[目录](https://www.proceedings.com/content/073/073533webtoc.pdf)，Check suggested |
| pan2023-design-of-a-2 / 10.1117/12.2688600 | 标题、作者 Pan/Gao/Bai、2023 及会议一致；12765:127651V。 | [作者平台](https://www.researchgate.net/publication/376030649_Design_of_a_single-sensor_gazing_panoramic_stereo_imaging_system_with_no_central_blind_area)、[会议录目录](https://www.proceedings.com/content/073/073533webtoc.pdf)，Check suggested |
| greggio2024-opto-mechanical-design / 10.1117/12.3020431 | 机构存档出版社原文确认标题、10 位作者顺序、2024、会议录及 DOI；13092:130927J。源库 affiliation 写 International Optical Inst./US 与原文 INAF、Politecnico di Milano、Università di Padova（Italy）冲突，须修正机构标签。 | [INAF 出版社原文](https://openaccess.inaf.it/bitstream/20.500.12386/36749/1/130927J.pdf)、[大学机构记录](https://www.research.unipd.it/handle/11577/3548649?mode=complete)，书目 Verified；机构 Needs fix |
| tsyganok2024-investigation-and-design / 10.1117/12.3038905 | 标题、作者三人、2024、会议名在作者平台匹配；13237:132370M。作者 Darya/Darya D. 中间名差异须原文确认；DOI 待解析。 | [作者平台](https://www.researchgate.net/publication/386184054_Investigation_and_design_of_car_panoramic_system_based_on_dual-band)、[会议录目录](https://www.proceedings.com/content/079/079373webtoc.pdf)，Check suggested |

## 不可直接视为全文核验

多数二级数据库虽匹配当前作者，仍可能继承同一上游记录；没有把这种匹配升级为多源 Verified。源库多个 ID 沿用错误作者旧名（wang、macewen），当前 authors 与可见证据大多匹配，建议保留稳定 ID，避免破坏关联。所有技术参数和摘要仍需逐文全文审核。
